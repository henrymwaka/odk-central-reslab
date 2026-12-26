'use strict';

const { normalizeAccuracy } = require('./odk-accuracy');

const IDENTITY_FIELDS = [
  'submissionId',
  'fieldPath',
  'revisionId'
];

function identityKey(identity) {
  if (!identity || typeof identity !== 'object')
    return null;

  for (const field of IDENTITY_FIELDS) {
    if (typeof identity[field] !== 'string' ||
        !identity[field].trim())
      return null;
  }

  const repeatContext = identity.repeatContext ?? [];

  if (!Array.isArray(repeatContext))
    return null;

  for (const item of repeatContext) {
    if (!item || typeof item.path !== 'string' ||
        !Number.isInteger(item.index) || item.index < 0)
      return null;
  }

  if (identity.repeatIndex !== undefined &&
      (!Number.isInteger(identity.repeatIndex) ||
       identity.repeatIndex < 0))
    return null;

  return JSON.stringify({
    submissionId: identity.submissionId,
    fieldPath: identity.fieldPath,
    revisionId: identity.revisionId,
    repeatIndex: identity.repeatIndex ?? null,
    repeatContext
  });
}

function reconcileGpsEvidence(evidence, options = {}) {
  if (!Array.isArray(evidence) || evidence.length === 0)
    throw new TypeError('GPS_EVIDENCE_ARRAY_REQUIRED');

  const tolerance = options.toleranceMeters ?? 0;

  if (!Number.isFinite(tolerance) || tolerance < 0)
    throw new RangeError('INVALID_ACCURACY_RECONCILIATION_TOLERANCE');

  const keys = evidence.map(item => identityKey(item.identity));

  if (keys.some(key => key === null)) {
    return {
      status: 'SOURCE_VERSION_UNRESOLVED',
      value: null,
      evidence,
      issues: ['SOURCE_IDENTITY_INCOMPLETE']
    };
  }

  if (new Set(keys).size !== 1) {
    return {
      status: 'SOURCE_VERSION_UNRESOLVED',
      value: null,
      evidence,
      issues: ['SOURCE_IDENTITIES_DO_NOT_MATCH']
    };
  }

  const normalized = evidence.map(item =>
    normalizeAccuracy(item.value, item.source)
  );

  const available = normalized.filter(item => item.valid);
  const invalid = normalized.filter(
    item => item.status === 'ACCURACY_INVALID'
  );

  const missing = normalized.filter(
    item => item.status === 'ACCURACY_NOT_PROVIDED'
  );

  if (available.length === 0) {
    return {
      status: invalid.length > 0
        ? 'ACCURACY_INVALID'
        : 'ACCURACY_NOT_PROVIDED',
      value: null,
      identity: evidence[0].identity,
      evidence: normalized,
      issues: invalid.length > 0
        ? ['NO_VALID_ACCURACY_EVIDENCE']
        : ['NO_ACCURACY_EVIDENCE']
    };
  }

  const values = available.map(item => item.value);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);

  if (maximum - minimum > tolerance) {
    return {
      status: 'ACCURACY_CONFLICT',
      value: null,
      minimum,
      maximum,
      identity: evidence[0].identity,
      evidence: normalized,
      issues: ['ACCURACY_SOURCES_DISAGREE']
    };
  }

  const result = {
    status: 'ACCURACY_RECOVERED',
    value: values[0],
    identity: evidence[0].identity,
    evidence: normalized,
    issues: []
  };

  if (missing.length > 0)
    result.issues.push('SOME_SOURCES_DID_NOT_PROVIDE_ACCURACY');

  if (invalid.length > 0)
    result.issues.push('SOME_SOURCES_PROVIDED_INVALID_ACCURACY');

  return result;
}

module.exports = { reconcileGpsEvidence };
