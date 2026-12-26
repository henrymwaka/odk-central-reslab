'use strict';

const IDENTIFIER_PATTERN = /^[a-z][a-z0-9_]*$/;

function validateVariableId(value) {
  return typeof value === 'string' &&
    IDENTIFIER_PATTERN.test(value);
}

function validateRecordId(value, policy = {}) {
  if (typeof value !== 'string' || value.trim() !== value)
    return { valid: false, reason: 'INVALID_RECORD_ID' };

  const min = policy.minLength ?? 3;
  const max = policy.maxLength ?? 80;
  const pattern = policy.pattern ?? /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

  if (value.length < min || value.length > max || !pattern.test(value))
    return { valid: false, reason: 'RECORD_ID_FORMAT_INVALID' };

  return { valid: true, value };
}

function findDuplicateIdentifiers(values) {
  const seen = new Set();
  const duplicates = new Set();

  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }

  return [...duplicates].sort();
}

module.exports = {
  validateVariableId,
  validateRecordId,
  findDuplicateIdentifiers
};
