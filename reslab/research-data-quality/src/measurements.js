'use strict';

function validateMeasurement(value, definition) {
  const issues = [];

  if (!Number.isFinite(value))
    return { valid: false, issues: ['MEASUREMENT_NOT_FINITE'] };

  if (definition.data_type === 'integer' && !Number.isInteger(value))
    issues.push('INTEGER_REQUIRED');

  const rules = definition.validation || {};

  if (rules.minimum !== undefined && value < rules.minimum)
    issues.push('BELOW_MINIMUM');

  if (rules.maximum !== undefined && value > rules.maximum)
    issues.push('ABOVE_MAXIMUM');

  if (definition.precision !== undefined) {
    const factor = 10 ** definition.precision;
    if (Math.abs(value * factor - Math.round(value * factor)) > 1e-8)
      issues.push('PRECISION_EXCEEDED');
  }

  return { valid: issues.length === 0, issues };
}

module.exports = { validateMeasurement };
