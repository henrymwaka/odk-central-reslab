'use strict';

const FIELD_STATES = new Set(['VALID', 'MISSING', 'INVALID']);

const DEFAULT_POLICY = Object.freeze({
  minimumEnumeratorSampleSize: 10,
  temporalGranularity: 'daily'
});

function ratio(numerator, denominator) {
  return denominator ? numerator / denominator * 100 : null;
}

function validDate(value) {
  if (typeof value !== 'string') return false;

  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
  );

  if (!match) return false;

  const [, y, m, d, h, min, sec] = match;
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);

  const daysInMonth = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  if (month < 1 || month > 12 ||
      day < 1 || day > daysInMonth ||
      Number(h) > 23 ||
      Number(min) > 59 ||
      Number(sec) > 59)
    return false;

  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp);
}

function normalizeSubmission(record, index) {
  const issues = [];

  if (!record || typeof record !== 'object')
    return { index, valid: false, issues: ['SUBMISSION_REQUIRED'] };

  const identity = record.identity;

  if (!identity ||
      typeof identity.submissionId !== 'string' ||
      !identity.submissionId.trim() ||
      typeof identity.revisionId !== 'string' ||
      !identity.revisionId.trim())
    issues.push('SUBMISSION_IDENTITY_INVALID');

  if (typeof record.formId !== 'string' || !record.formId.trim())
    issues.push('FORM_ID_REQUIRED');

  if (!validDate(record.submittedAt))
    issues.push('SUBMISSION_DATE_INVALID');

  if (!Array.isArray(record.requiredFields))
    issues.push('REQUIRED_FIELDS_ARRAY_INVALID');

  const fields = Array.isArray(record.requiredFields)
    ? record.requiredFields
    : [];

  const seenFields = new Set();

  for (const field of fields) {
    if (!field || typeof field.fieldId !== 'string' ||
        !field.fieldId.trim()) {
      issues.push('FIELD_ID_INVALID');
      continue;
    }

    if (seenFields.has(field.fieldId))
      issues.push(`DUPLICATE_FIELD:${field.fieldId}`);

    seenFields.add(field.fieldId);

    if (!FIELD_STATES.has(field.status))
      issues.push(`FIELD_STATUS_INVALID:${field.fieldId}`);
  }

  const gps = Array.isArray(record.gpsObservations)
    ? record.gpsObservations
    : [];

  if (record.gpsObservations !== undefined &&
      !Array.isArray(record.gpsObservations))
    issues.push('GPS_OBSERVATIONS_INVALID');

  return {
    index,
    valid: issues.length === 0,
    issues,
    identity,
    formId: record.formId,
    enumeratorId:
      typeof record.enumeratorId === 'string' &&
      record.enumeratorId.trim()
        ? record.enumeratorId
        : null,
    submittedAt: record.submittedAt,
    stratumId:
      typeof record.stratumId === 'string'
        ? record.stratumId
        : null,
    fields,
    gps
  };
}

function validatePolicy(policy = {}) {
  const result = {
    ...DEFAULT_POLICY,
    ...policy
  };

  if (!Number.isInteger(result.minimumEnumeratorSampleSize) ||
      result.minimumEnumeratorSampleSize < 1)
    throw new RangeError('INVALID_MINIMUM_ENUMERATOR_SAMPLE_SIZE');

  if (!['daily', 'weekly', 'monthly'].includes(
    result.temporalGranularity
  ))
    throw new RangeError('INVALID_TEMPORAL_GRANULARITY');

  return result;
}

function fieldSummary(submissions) {
  const fields = new Map();

  for (const submission of submissions) {
    for (const field of submission.fields) {
      if (!fields.has(field.fieldId)) {
        fields.set(field.fieldId, {
          field_id: field.fieldId,
          total: 0,
          valid: 0,
          missing: 0,
          invalid: 0
        });
      }

      const summary = fields.get(field.fieldId);
      summary.total++;
      summary[field.status.toLowerCase()]++;
    }
  }

  return [...fields.values()]
    .sort((a, b) => a.field_id.localeCompare(b.field_id))
    .map(item => ({
      ...item,
      completeness_percent: ratio(
        item.valid,
        item.total
      ),
      validity_percent: ratio(
        item.valid,
        item.valid + item.invalid
      )
    }));
}

function aggregateSubmissions(submissions) {
  let totalFields = 0;
  let validFields = 0;
  let missingFields = 0;
  let invalidFields = 0;

  for (const submission of submissions) {
    for (const field of submission.fields) {
      totalFields++;
      if (field.status === 'VALID') validFields++;
      if (field.status === 'MISSING') missingFields++;
      if (field.status === 'INVALID') invalidFields++;
    }
  }

  const gpsTotal = submissions.reduce(
    (sum, item) => sum + item.gps.length, 0
  );

  const gpsValid = submissions.reduce(
    (sum, item) => sum + item.gps.filter(point =>
      point &&
      Number.isFinite(point.latitude) &&
      point.latitude >= -90 &&
      point.latitude <= 90 &&
      Number.isFinite(point.longitude) &&
      point.longitude >= -180 &&
      point.longitude <= 180
    ).length,
    0
  );

  return {
    submission_count: submissions.length,
    field_observations: {
      total: totalFields,
      valid: validFields,
      missing: missingFields,
      invalid: invalidFields,
      completeness_percent: ratio(validFields, totalFields),
      validity_percent: ratio(
        validFields,
        validFields + invalidFields
      )
    },
    gps: {
      observations: gpsTotal,
      valid: gpsValid,
      invalid: gpsTotal - gpsValid,
      coverage_percent: ratio(gpsValid, gpsTotal),
      submissions_with_valid_gps: submissions.filter(item =>
        item.gps.some(point =>
          point &&
          Number.isFinite(point.latitude) &&
          point.latitude >= -90 &&
          point.latitude <= 90 &&
          Number.isFinite(point.longitude) &&
          point.longitude >= -180 &&
          point.longitude <= 180
        )
      ).length
    }
  };
}

function groupBy(items, keyFunction) {
  const groups = new Map();

  for (const item of items) {
    const key = keyFunction(item);

    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  return groups;
}

function assessEnumerators(submissions, policy) {
  const groups = groupBy(
    submissions,
    item => item.enumeratorId || 'UNASSIGNED'
  );

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([enumeratorId, records]) => {
      const metrics = aggregateSubmissions(records);

      return {
        enumerator_id: enumeratorId,
        ...metrics,
        sample_size_status:
          records.length >= policy.minimumEnumeratorSampleSize
            ? 'SUFFICIENT_FOR_CONFIGURED_MINIMUM'
            : 'INSUFFICIENT_SAMPLE_SIZE',
        ranking: null
      };
    });
}

function assessForms(submissions) {
  const groups = groupBy(submissions, item => item.formId);

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([formId, records]) => ({
      form_id: formId,
      ...aggregateSubmissions(records),
      fields: fieldSummary(records)
    }));
}

function temporalKey(value, granularity) {
  const date = new Date(value);
  const day = date.toISOString().slice(0, 10);

  if (granularity === 'daily') return day;

  if (granularity === 'monthly')
    return day.slice(0, 7);

  const start = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  ));

  const weekday = start.getUTCDay() || 7;
  start.setUTCDate(start.getUTCDate() - weekday + 1);

  return start.toISOString().slice(0, 10);
}

function assessTemporalTrends(submissions, granularity) {
  const groups = groupBy(
    submissions,
    item => temporalKey(item.submittedAt, granularity)
  );

  return {
    granularity,
    periods: [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, records]) => ({
        period,
        ...aggregateSubmissions(records)
      }))
  };
}

function assessSamplingCoverage(submissions, plan) {
  if (plan === undefined || plan === null)
    return {
      configured: false,
      status: 'SAMPLING_PLAN_NOT_PROVIDED',
      strata: []
    };

  if (!Array.isArray(plan) || plan.length === 0)
    throw new TypeError('SAMPLING_PLAN_INVALID');

  const seen = new Set();

  for (const stratum of plan) {
    if (!stratum ||
        typeof stratum.stratumId !== 'string' ||
        !stratum.stratumId.trim() ||
        !Number.isInteger(stratum.target) ||
        stratum.target < 0)
      throw new TypeError('SAMPLING_STRATUM_INVALID');

    if (seen.has(stratum.stratumId))
      throw new TypeError('DUPLICATE_SAMPLING_STRATUM');

    seen.add(stratum.stratumId);
  }

  const actual = new Map();

  for (const submission of submissions) {
    if (submission.stratumId) {
      actual.set(
        submission.stratumId,
        (actual.get(submission.stratumId) || 0) + 1
      );
    }
  }

  const strata = plan.map(item => {
    const count = actual.get(item.stratumId) || 0;

    return {
      stratum_id: item.stratumId,
      target: item.target,
      actual: count,
      remaining: Math.max(0, item.target - count),
      excess: Math.max(0, count - item.target),
      coverage_percent: ratio(count, item.target),
      status: count < item.target
        ? 'BELOW_TARGET'
        : count > item.target
          ? 'ABOVE_TARGET'
          : 'TARGET_MET'
    };
  });

  const actualTotal = strata.reduce(
    (sum, item) => sum + item.actual, 0
  );

  const matchedTotal = strata.reduce(
    (sum, item) => sum + item.target, 0
  );

  return {
    configured: true,
    status: strata.some(item => item.status === 'BELOW_TARGET')
      ? 'TARGETS_NOT_MET'
      : 'TARGETS_MET',
    target_total: matchedTotal,
    observed_in_planned_strata: actualTotal,
    unassigned_or_unplanned_submissions:
      submissions.filter(item =>
        !item.stratumId || !seen.has(item.stratumId)
      ).length,
    strata
  };
}

function assessStudyQuality(records, options = {}) {
  if (!Array.isArray(records))
    throw new TypeError('SUBMISSIONS_ARRAY_REQUIRED');

  const policy = validatePolicy(options.policy);

  const assessed = records.map(normalizeSubmission);
  const valid = assessed.filter(item => item.valid);
  const invalid = assessed.filter(item => !item.valid);

  const identities = new Set();
  const duplicates = [];
  const unique = [];

  for (const item of valid) {
    const key = JSON.stringify([
      item.identity.submissionId,
      item.identity.revisionId
    ]);

    if (identities.has(key)) {
      duplicates.push(key);
      continue;
    }

    identities.add(key);
    unique.push(item);
  }

  const study = aggregateSubmissions(unique);

  return {
    report_version: '1.0.0',
    report_type: 'STUDY_SCIENTIFIC_QUALITY',
    study_id: options.studyId || null,
    policy,
    study: {
      ...study,
      valid_input_submissions: unique.length,
      invalid_input_submissions: invalid.length,
      duplicate_submission_revisions: duplicates.length,
      duplicate_identities: duplicates,
      completeness_denominator: 'REQUIRED_FIELD_OBSERVATIONS',
      validity_denominator: 'OBSERVED_FIELD_VALUES'
    },
    enumerators: assessEnumerators(unique, policy),
    forms: assessForms(unique),
    temporal: assessTemporalTrends(
      unique,
      policy.temporalGranularity
    ),
    sampling: assessSamplingCoverage(
      unique,
      options.samplingPlan
    ),
    validation_findings: invalid.map(item => ({
      input_index: item.index,
      issues: item.issues
    }))
  };
}

module.exports = {
  assessStudyQuality,
  assessSamplingCoverage,
  assessTemporalTrends,
  assessEnumerators,
  assessForms,
  normalizeStudySubmission: normalizeSubmission,
  DEFAULT_STUDY_POLICY: DEFAULT_POLICY
};

// Public normalization alias for controlled integrations.
module.exports.normalizeStudySubmission = normalizeSubmission;
