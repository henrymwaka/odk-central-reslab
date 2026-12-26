'use strict';

const { validateDictionary } = require('./dictionary');
const { validateRecordId } = require('./identifiers');
const { validateMeasurement } = require('./measurements');
const { assessGps } = require('./geospatial');

function validateRecord(record, dictionary, policy = {}) {
  const issues = [];

  const identifier = validateRecordId(
    record.record_id,
    policy.identifier || {}
  );

  if (!identifier.valid)
    issues.push({
      field: 'record_id',
      code: identifier.reason,
      severity: 'error'
    });

  for (const variable of dictionary.variables) {
    const value = record.values?.[variable.variable_id];

    if ((value === undefined || value === null || value === '') &&
        variable.required) {
      issues.push({
        field: variable.variable_id,
        code: 'REQUIRED_VALUE_MISSING',
        severity: 'error'
      });
      continue;
    }

    if (value === undefined || value === null || value === '') continue;

    if (['decimal', 'integer'].includes(variable.data_type)) {
      const result = validateMeasurement(value, variable);

      for (const code of result.issues)
        issues.push({
          field: variable.variable_id,
          code,
          severity: 'error'
        });
    }
  }

  if (record.gps) {
    const result = assessGps(record.gps, policy.gps || {});

    for (const code of result.issues) {
      issues.push({
        field: 'gps',
        code,
        severity: code === 'GPS_ACCURACY_EXCEEDS_POLICY' &&
          (policy.gps?.mode || 'warn') === 'warn'
          ? 'warning'
          : 'error'
      });
    }
  }

  return {
    valid: issues.every(issue => issue.severity !== 'error'),
    dictionary: {
      id: dictionary.dictionary_id,
      version: dictionary.version
    },
    record_id: record.record_id,
    issues
  };
}

function validateBatch(records, dictionary, policy = {}) {
  const ids = new Set();

  const results = records.map(record => {
    const result = validateRecord(record, dictionary, policy);

    if (ids.has(record.record_id)) {
      result.issues.push({
        field: 'record_id',
        code: 'DUPLICATE_RECORD_ID',
        severity: 'error'
      });
      result.valid = false;
    }

    ids.add(record.record_id);
    return result;
  });

  return {
    dictionary_id: dictionary.dictionary_id,
    dictionary_version: dictionary.version,
    total: results.length,
    passed: results.filter(r => r.valid).length,
    failed: results.filter(r => !r.valid).length,
    results
  };
}

module.exports = { validateRecord, validateBatch };
