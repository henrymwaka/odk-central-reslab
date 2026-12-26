'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const { validateVariableId } = require('./identifiers');
const { validateUnit } = require('./units');

const schema = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../schema/dictionary.schema.json'),
  'utf8'
));

const ajv = new Ajv2020({
  allErrors: true,
  strict: true
});

const validateSchema = ajv.compile(schema);

function validateDictionary(dictionary) {
  if (!dictionary || typeof dictionary !== 'object' ||
      Array.isArray(dictionary)) {
    return { valid: false, errors: ['DICTIONARY_NOT_OBJECT'] };
  }

  const errors = [];

  if (!validateSchema(dictionary)) {
    for (const error of validateSchema.errors || []) {
      errors.push(
        `${error.instancePath || '/'}:${error.keyword}:${error.message}`
      );
    }
  }

  const ids = new Set();

  for (const variable of dictionary.variables || []) {
    if (!validateVariableId(variable.variable_id))
      errors.push(`INVALID_VARIABLE_ID:${variable.variable_id}`);

    if (ids.has(variable.variable_id))
      errors.push(`DUPLICATE_VARIABLE_ID:${variable.variable_id}`);

    ids.add(variable.variable_id);

    if (variable.unit && !validateUnit(variable.unit).valid)
      errors.push(`UNKNOWN_UNIT:${variable.variable_id}:${variable.unit}`);

    const rules = variable.validation || {};

    if (rules.minimum !== undefined &&
        rules.maximum !== undefined &&
        rules.minimum > rules.maximum)
      errors.push(`INVALID_RANGE:${variable.variable_id}`);

    if (variable.data_type === 'choice' &&
        (!Array.isArray(variable.choices) ||
         variable.choices.length === 0))
      errors.push(`CHOICES_REQUIRED:${variable.variable_id}`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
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
