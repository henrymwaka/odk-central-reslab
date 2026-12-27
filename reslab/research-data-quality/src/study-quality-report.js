'use strict';

const { createHash } = require('node:crypto');
const { assessStudyQuality } = require('./study-quality');

function canonicalize(value) {
  if (Array.isArray(value))
    return value.map(canonicalize);

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort().map(key => [
        key,
        canonicalize(value[key])
      ])
    );
  }

  return value;
}

function createStudyQualityReport(submissions, options = {}) {
  const assessment = assessStudyQuality(submissions, options);

  const fingerprint = createHash('sha256')
    .update(JSON.stringify(canonicalize(assessment)))
    .digest('hex');

  return {
    ...assessment,
    generated_at: options.generatedAt || new Date().toISOString(),
    sha256: fingerprint
  };
}

module.exports = { createStudyQualityReport };
