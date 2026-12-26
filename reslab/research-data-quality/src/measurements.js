'use strict';

function validateMeasurement(value, definition) {
  const issues = [];

  if (typeof value !== 'number' || !Number.isFinite(value))
    return { valid: false, issues: ['MEASUREMENT_NOT_FINITE'] };

  if (definition.data_type === 'integer' && !Number.isInteger(value))
    issues.push('INTEGER_REQUIRED');

  if (!['integer', 'decimal'].includes(definition.data_type))
    issues.push('NUMERIC_TYPE_REQUIRED');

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


function validateValue(value, definition) {
  if (value === null || value === undefined || value === '') {
    return definition.required
      ? { valid: false, issues: ['REQUIRED_VALUE_MISSING'] }
      : { valid: true, issues: [] };
  }

  switch (definition.data_type) {
    case 'string':
      return typeof value === 'string'
        ? { valid: true, issues: [] }
        : { valid: false, issues: ['STRING_REQUIRED'] };

    case 'integer':
    case 'decimal':
      return validateMeasurement(value, definition);

    case 'boolean':
      return typeof value === 'boolean'
        ? { valid: true, issues: [] }
        : { valid: false, issues: ['BOOLEAN_REQUIRED'] };

    case 'date': {
      const valid = typeof value === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
        new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

      return valid
        ? { valid: true, issues: [] }
        : { valid: false, issues: ['INVALID_DATE'] };
    }

    case 'choice':
      return Array.isArray(definition.choices) &&
        definition.choices.includes(value)
        ? { valid: true, issues: [] }
        : { valid: false, issues: ['CHOICE_NOT_ALLOWED'] };

    default:
      return { valid: false, issues: ['UNSUPPORTED_DATA_TYPE'] };
  }
}

module.exports = { validateMeasurement, validateValue };
