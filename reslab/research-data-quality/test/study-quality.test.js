'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../src');

function submission(id, overrides = {}) {
  return {
    identity: {
      submissionId: id,
      revisionId: `REV-${id}`
    },
    formId: 'SOIL-FORM-V1',
    enumeratorId: 'ENUM-001',
    submittedAt: '2026-12-27T09:00:00Z',
    stratumId: 'NORTH',
    requiredFields: [
      { fieldId: 'soil_ph', status: 'VALID' },
      { fieldId: 'soil_carbon', status: 'VALID' },
      { fieldId: 'soil_depth', status: 'MISSING' }
    ],
    gpsObservations: [
      { latitude: 0.3, longitude: 32.5 }
    ],
    ...overrides
  };
}

test('study aggregation counts submissions', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('B')
  ]);

  assert.equal(result.study.submission_count, 2);
});

test('study completeness uses required field denominator', () => {
  const result = api.assessStudyQuality([
    submission('A')
  ]);

  assert.equal(result.study.field_observations.total, 3);
  assert.equal(result.study.field_observations.valid, 2);
  assert.equal(result.study.field_observations.missing, 1);
  assert.ok(Math.abs(
    result.study.field_observations.completeness_percent -
    66.6666666667
  ) < 0.000001);
});

test('validity excludes missing values from its denominator', () => {
  const result = api.assessStudyQuality([
    submission('A', {
      requiredFields: [
        { fieldId: 'a', status: 'VALID' },
        { fieldId: 'b', status: 'INVALID' },
        { fieldId: 'c', status: 'MISSING' }
      ]
    })
  ]);

  assert.equal(
    result.study.field_observations.validity_percent,
    50
  );
});

test('invalid submission structure is reported', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    { formId: 'X' }
  ]);

  assert.equal(result.study.valid_input_submissions, 1);
  assert.equal(result.study.invalid_input_submissions, 1);
});

test('duplicate submission revision is detected', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('A')
  ]);

  assert.equal(result.study.duplicate_submission_revisions, 1);
});

test('different revisions are not duplicate identities', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('A', {
      identity: {
        submissionId: 'A',
        revisionId: 'REV-A-2'
      }
    })
  ]);

  assert.equal(result.study.duplicate_submission_revisions, 0);
});

test('GPS coverage counts valid GPS observations', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('B', {
      gpsObservations: [
        { latitude: 91, longitude: 32 }
      ]
    })
  ]);

  assert.equal(result.study.gps.observations, 2);
  assert.equal(result.study.gps.valid, 1);
  assert.equal(result.study.gps.coverage_percent, 50);
});

test('enumerator groups remain separate', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('B', { enumeratorId: 'ENUM-002' })
  ]);

  assert.equal(result.enumerators.length, 2);
});

test('small enumerator samples are explicitly flagged', () => {
  const result = api.assessStudyQuality([
    submission('A')
  ]);

  assert.equal(
    result.enumerators[0].sample_size_status,
    'INSUFFICIENT_SAMPLE_SIZE'
  );
});

test('enumerator ranking is never automatically generated', () => {
  const result = api.assessStudyQuality([
    submission('A')
  ]);

  assert.equal(result.enumerators[0].ranking, null);
});

test('unassigned enumerators are retained', () => {
  const result = api.assessStudyQuality([
    submission('A', { enumeratorId: null })
  ]);

  assert.equal(result.enumerators[0].enumerator_id, 'UNASSIGNED');
});

test('form-level field completeness is calculated', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('B')
  ]);

  assert.equal(result.forms.length, 1);
  assert.equal(result.forms[0].fields.length, 3);
  assert.equal(result.forms[0].fields[0].field_id, 'soil_carbon');
});

test('different forms are assessed separately', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('B', { formId: 'WATER-FORM-V1' })
  ]);

  assert.equal(result.forms.length, 2);
});

test('daily temporal groups are ordered', () => {
  const result = api.assessStudyQuality([
    submission('A', { submittedAt: '2026-12-28T09:00:00Z' }),
    submission('B', { submittedAt: '2026-12-27T09:00:00Z' })
  ]);

  assert.deepEqual(
    result.temporal.periods.map(item => item.period),
    ['2026-12-27', '2026-12-28']
  );
});

test('weekly temporal grouping uses Monday UTC', () => {
  const result = api.assessStudyQuality([
    submission('A', { submittedAt: '2026-12-21T09:00:00Z' }),
    submission('B', { submittedAt: '2026-12-27T09:00:00Z' })
  ], {
    policy: { temporalGranularity: 'weekly' }
  });

  assert.equal(result.temporal.periods.length, 1);
  assert.equal(result.temporal.periods[0].period, '2026-12-21');
});

test('monthly temporal grouping is supported', () => {
  const result = api.assessStudyQuality([
    submission('A')
  ], {
    policy: { temporalGranularity: 'monthly' }
  });

  assert.equal(result.temporal.periods[0].period, '2026-12');
});

test('sampling targets are assessed by stratum', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('B')
  ], {
    samplingPlan: [
      { stratumId: 'NORTH', target: 3 },
      { stratumId: 'SOUTH', target: 2 }
    ]
  });

  assert.equal(result.sampling.status, 'TARGETS_NOT_MET');
  assert.equal(result.sampling.strata[0].actual, 2);
  assert.equal(result.sampling.strata[0].remaining, 1);
});

test('sampling plan identifies unplanned submissions', () => {
  const result = api.assessStudyQuality([
    submission('A', { stratumId: 'WEST' })
  ], {
    samplingPlan: [
      { stratumId: 'NORTH', target: 2 }
    ]
  });

  assert.equal(
    result.sampling.unassigned_or_unplanned_submissions,
    1
  );
});

test('sampling plan is explicitly unconfigured when absent', () => {
  const result = api.assessStudyQuality([submission('A')]);

  assert.equal(result.sampling.configured, false);
  assert.equal(
    result.sampling.status,
    'SAMPLING_PLAN_NOT_PROVIDED'
  );
});

test('invalid sampling targets are rejected', () => {
  assert.throws(
    () => api.assessSamplingCoverage([], [
      { stratumId: 'NORTH', target: -1 }
    ]),
    /SAMPLING_STRATUM_INVALID/
  );
});

test('duplicate sampling strata are rejected', () => {
  assert.throws(
    () => api.assessSamplingCoverage([], [
      { stratumId: 'NORTH', target: 2 },
      { stratumId: 'NORTH', target: 3 }
    ]),
    /DUPLICATE_SAMPLING_STRATUM/
  );
});

test('invalid temporal policy is rejected', () => {
  assert.throws(
    () => api.assessStudyQuality([], {
      policy: { temporalGranularity: 'hourly' }
    }),
    /INVALID_TEMPORAL_GRANULARITY/
  );
});

test('minimum enumerator sample policy is configurable', () => {
  const result = api.assessStudyQuality([
    submission('A')
  ], {
    policy: { minimumEnumeratorSampleSize: 1 }
  });

  assert.equal(
    result.enumerators[0].sample_size_status,
    'SUFFICIENT_FOR_CONFIGURED_MINIMUM'
  );
});

test('study report includes all study-level assessments', () => {
  const report = api.createStudyQualityReport([
    submission('A')
  ], {
    studyId: 'SYNTHETIC-STUDY'
  });

  assert.equal(report.report_type, 'STUDY_SCIENTIFIC_QUALITY');
  assert.ok(report.enumerators);
  assert.ok(report.forms);
  assert.ok(report.temporal);
  assert.ok(report.sampling);
  assert.equal(report.sha256.length, 64);
});

test('study report fingerprints are reproducible', () => {
  const records = [submission('A')];

  const first = api.createStudyQualityReport(records, {
    generatedAt: '2026-12-27T00:00:00Z'
  });

  const second = api.createStudyQualityReport(records, {
    generatedAt: '2026-12-28T00:00:00Z'
  });

  assert.equal(first.sha256, second.sha256);
});

test('duplicate revisions do not inflate study submission totals', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('A')
  ]);

  assert.equal(result.study.submission_count, 1);
  assert.equal(result.study.valid_input_submissions, 1);
  assert.equal(result.study.duplicate_submission_revisions, 1);
});

test('duplicate revisions do not inflate enumerator totals', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('A')
  ]);

  assert.equal(result.enumerators[0].submission_count, 1);
});

test('duplicate revisions do not inflate sampling coverage', () => {
  const result = api.assessStudyQuality([
    submission('A'),
    submission('A')
  ], {
    samplingPlan: [
      { stratumId: 'NORTH', target: 2 }
    ]
  });

  assert.equal(result.sampling.strata[0].actual, 1);
  assert.equal(result.sampling.strata[0].remaining, 1);
});

test('invalid calendar rollover dates are rejected', () => {
  const result = api.assessStudyQuality([
    submission('A', {
      submittedAt: '2026-02-30T09:00:00Z'
    })
  ]);

  assert.equal(result.study.invalid_input_submissions, 1);
});

test('timezone offsets are accepted in valid ISO timestamps', () => {
  const result = api.assessStudyQuality([
    submission('A', {
      submittedAt: '2026-12-27T12:00:00+03:00'
    })
  ]);

  assert.equal(result.study.valid_input_submissions, 1);
});
