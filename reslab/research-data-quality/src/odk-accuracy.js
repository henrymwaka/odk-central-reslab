'use strict';

function normalizeAccuracy(value, source) {
  if (typeof source !== 'string' || !source.trim()) {
    return {
      valid: false,
      status: 'ACCURACY_SOURCE_UNIDENTIFIED',
      source: null,
      value: null
    };
  }

  if (value === null || value === undefined || value === '') {
    return {
      valid: false,
      status: 'ACCURACY_NOT_PROVIDED',
      source,
      value: null
    };
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return {
      valid: false,
      status: 'ACCURACY_INVALID',
      source,
      value: null
    };
  }

  if (value < 0) {
    return {
      valid: false,
      status: 'ACCURACY_INVALID',
      source,
      value
    };
  }

  return {
    valid: true,
    status: 'ACCURACY_AVAILABLE',
    source,
    value
  };
}

function normalizeAccuracyArray(values, source) {
  if (!Array.isArray(values)) {
    return {
      valid: false,
      status: 'ACCURACY_ARRAY_INVALID',
      source,
      values: []
    };
  }

  const results = values.map(value =>
    normalizeAccuracy(value, source)
  );

  return {
    valid: results.every(result =>
      result.status !== 'ACCURACY_INVALID'
    ),
    source,
    count: results.length,
    available: results.filter(x => x.valid).length,
    missing: results.filter(
      x => x.status === 'ACCURACY_NOT_PROVIDED'
    ).length,
    invalid: results.filter(
      x => x.status === 'ACCURACY_INVALID'
    ).length,
    values: results
  };
}

module.exports = {
  normalizeAccuracy,
  normalizeAccuracyArray
};
