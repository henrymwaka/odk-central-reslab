'use strict';

const { reconcileGpsEvidence } = require('./gps-reconciliation');
const { compareCoordinates } = require('./gps-coordinate-reconciliation');

function reconcileGpsSources(sources, options = {}) {
  if (!sources || typeof sources !== 'object')
    throw new TypeError('GPS_SOURCES_REQUIRED');

  const available = Object.entries(sources)
    .filter(([, value]) => value != null);

  if (available.length < 2) {
    return {
      status: 'SOURCE_MISSING',
      issues: ['INSUFFICIENT_SOURCES'],
      sources: available.map(([name]) => name)
    };
  }

  const records = available.map(([name, value]) => ({
    name,
    ...value
  }));

  const identities = records.map(record =>
    record.identity
  );

  const identity = identities[0];

  const sameIdentity = identities.every(item =>
    item &&
    item.submissionId === identity?.submissionId &&
    item.fieldPath === identity?.fieldPath &&
    item.revisionId === identity?.revisionId &&
    JSON.stringify(item.repeatContext ?? []) ===
      JSON.stringify(identity?.repeatContext ?? [])
  );

  if (!sameIdentity) {
    return {
      status: 'IDENTITY_UNRESOLVED',
      issues: ['CROSS_SOURCE_IDENTITIES_DO_NOT_MATCH']
    };
  }

  const coordinates = [];

  for (let i = 1; i < records.length; i++) {
    coordinates.push({
      source_a: records[0].name,
      source_b: records[i].name,
      ...compareCoordinates(records[0], records[i], options)
    });
  }

  const accuracy = reconcileGpsEvidence(
    records.map(record => ({
      source: record.source || record.name,
      value: record.accuracy_m,
      identity: record.identity
    })),
    { toleranceMeters: options.accuracyTolerance ?? 0 }
  );

  const coordinateConflict = coordinates.some(
    item => item.status === 'COORDINATE_MISMATCH'
  );

  const accuracyLost = records.some(
    record => record.accuracy_status === 'ACCURACY_NOT_PROVIDED'
  ) && records.some(
    record => record.accuracy_status === 'ACCURACY_AVAILABLE'
  );

  let status = 'CONSISTENT';

  if (coordinateConflict)
    status = 'COORDINATE_MISMATCH';
  else if (accuracy.status === 'ACCURACY_CONFLICT')
    status = 'ACCURACY_CONFLICT';
  else if (accuracyLost)
    status = 'ACCURACY_LOST';

  return {
    status,
    identity,
    source_count: records.length,
    sources: records.map(record => record.name),
    coordinates,
    accuracy,
    issues: [
      ...coordinates.flatMap(item => item.issues),
      ...accuracy.issues
    ]
  };
}

module.exports = { reconcileGpsSources };
