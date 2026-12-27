'use strict';

const { createHash } = require('node:crypto');

const {
  summarizeGpsQuality,
  detectSpatialDuplicates,
  detectSpatialOutliers,
  DEFAULT_POLICY
} = require('./scientific-quality');

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort().map(key => [
        key, canonicalize(value[key])
      ])
    );
  }

  return value;
}

function createScientificQualityReport(observations, options = {}) {
  const policy = options.policy || DEFAULT_POLICY;

  const report = {
    report_version: '1.0.0',
    report_type: 'SCIENTIFIC_GPS_QUALITY',
    study_id: options.studyId || null,
    policy,
    quality: summarizeGpsQuality(observations, policy),
    spatial_duplicates: detectSpatialDuplicates(observations, policy),
    spatial_outliers: detectSpatialOutliers(observations, policy)
  };

  const fingerprint = createHash('sha256')
    .update(JSON.stringify(canonicalize(report)))
    .digest('hex');

  return {
    ...report,
    generated_at: options.generatedAt || new Date().toISOString(),
    sha256: fingerprint
  };
}

module.exports = { createScientificQualityReport };
