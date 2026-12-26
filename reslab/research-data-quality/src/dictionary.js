'use strict';

const { validateVariableId } = require('./identifiers');
const { validateUnit } = require('./units');

const TYPES = new Set([
  'string', 'integer', 'decimal',
  'boolean', 'date', 'geopoint', 'choice'
]);

function validateDictionary(dictionary) {
  const errors = [];

  if (!dictionary || typeof dictionary !== 'object' ||
      Array.isArray(dictionary))
    return { valid: false, errors: ['DICTIONARY_NOT_OBJECT'] };

  if (!/^[a-z][a-z0-9_-]{2,79}$/.test(dictionary.dictionary_id || ''))
    errors.push('INVALID_DICTIONARY_ID');

  if (!/^\d+\.\d+\.\d+$/.test(dictionary.version || ''))
    errors.push('INVALID_DICTIONARY_VERSION');

  if (typeof dictionary.title !== 'string' ||
      dictionary.title.trim().length < 3)
    errors.push('INVALID_DICTIONARY_TITLE');

  if (!Array.isArray(dictionary.variables) ||
      dictionary.variables.length === 0) {
    errors.push('VARIABLES_REQUIRED');
    return { valid: false, errors };
  }

  const ids = [];

  for (const variable of dictionary.variables) {
    if (!validateVariableId(variable.variable_id))
      errors.push(`INVALID_VARIABLE_ID:${variable.variable_id}`);

    ids.push(variable.variable_id);

    if (typeof variable.label !== 'string' || !variable.label.trim())
      errors.push(`INVALID_LABEL:${variable.variable_id}`);

    if (typeof variable.definition !== 'string' ||
        variable.definition.trim().length < 5)
      errors.push(`INVALID_DEFINITION:${variable.variable_id}`);

    if (!TYPES.has(variable.data_type))
      errors.push(`INVALID_DATA_TYPE:${variable.variable_id}`);

    if (variable.unit &&
        !validateUnit(variable.unit).valid)
      errors.push(`UNKNOWN_UNIT:${variable.variable_id}:${variable.unit}`);

    const rule = variable.validation || {};

    if (rule.minimum !== undefined &&
        rule.maximum !== undefined &&
        rule.minimum > rule.maximum)
      errors.push(`INVALID_RANGE:${variable.variable_id}`);

    if (variable.precision !== undefined &&
        (!Number.isFinite(variable.precision) || variable.precision < 0))
      errors.push(`INVALID_PRECISION:${variable.variable_id}`);
  }

  const seen = new Set();

  for (const id of ids) {
    if (seen.has(id)) errors.push(`DUPLICATE_VARIABLE_ID:${id}`);
    seen.add(id);
  }

  return { valid: errors.length === 0, errors };
}

function assertDictionary(dictionary) {
  const result = validateDictionary(dictionary);

  if (!result.valid) {
    const error = new Error(result.errors.join('; '));
    error.code = 'INVALID_RESEARCH_DICTIONARY';
    error.details = result.errors;
    throw error;
  }

  return dictionary;
}

module.exports = { validateDictionary, assertDictionary };
