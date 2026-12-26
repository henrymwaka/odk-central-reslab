'use strict';

const { validateDictionary } = require('./dictionary');
const { validateRecordId } = require('./identifiers');
const { validateValue } = require('./measurements');
const { assessGps } = require('./geospatial');

function validateRecord(record, dictionary, policy = {}) {
  const dictionaryResult = validateDictionary(dictionary);

  if (!dictionaryResult.valid)
    throw new Error('INVALID_RESEARCH_DICTIONARY');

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

    if (variable.data_type === 'geopoint') {
      if (value === undefined || value === null || value === '') {
        if (variable.required)
          issues.push({
            field: variable.variable_id,
            code: 'REQUIRED_VALUE_MISSING',
            severity: 'error'
          });
        continue;
      }

      const gpsResult = assessGps(value, policy.gps || {});

      for (const code of gpsResult.issues)
        issues.push({
          field: variable.variable_id,
          code,
          severity: code === 'GPS_ACCURACY_EXCEEDS_POLICY' &&
            (policy.gps?.mode || 'warn') === 'warn'
            ? 'warning'
            : 'error'
        });

      continue;
    }

    const result = validateValue(value, variable);

    for (const code of result.issues)
      issues.push({
        field: variable.variable_id,
        code,
        severity: 'error'
      });

    if (value !== undefined && value !== null &&
        value !== '' &&
        Array.isArray(variable.validation?.allowed_values) &&
        !variable.validation.allowed_values.includes(value))
      issues.push({
        field: variable.variable_id,
        code: 'VALUE_NOT_ALLOWED',
        severity: 'error'
      });
  }

  if (record.gps !== undefined && record.gps !== null) {
    const result = assessGps(record.gps, policy.gps || {});

    for (const code of result.issues)
      issues.push({
        field: 'gps',
        code,
        severity: code === 'GPS_ACCURACY_EXCEEDS_POLICY' &&
          (policy.gps?.mode || 'warn') === 'warn'
          ? 'warning'
          : 'error'
      });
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
    warning_count: results.reduce(
      (n, r) => n + r.issues.filter(i => i.severity === 'warning').length,
      0
    ),
    results
  };
}

module.exports = { validateRecord, validateBatch };
