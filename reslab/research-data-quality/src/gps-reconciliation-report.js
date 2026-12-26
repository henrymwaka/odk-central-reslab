'use strict';

const { createHash } = require('node:crypto');

function createGpsReconciliationReport(results, options = {}) {
  if (!Array.isArray(results))
    throw new TypeError('RECONCILIATION_RESULTS_REQUIRED');

  const counts = {};

  for (const result of results)
    counts[result.status] = (counts[result.status] || 0) + 1;

  const canonicalPayload = {
    report_version: '1.0.0',
    total: results.length,
    counts,
    results
  };

  const fingerprint = createHash('sha256')
    .update(JSON.stringify(canonicalPayload))
    .digest('hex');

  return {
    ...canonicalPayload,
    generated_at: options.generatedAt || new Date().toISOString(),
    sha256: fingerprint
  };
}

module.exports = { createGpsReconciliationReport };
