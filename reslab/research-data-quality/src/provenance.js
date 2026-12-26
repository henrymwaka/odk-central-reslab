'use strict';

const { createHash } = require('node:crypto');
const { assertDictionary } = require('./dictionary');

function canonical(value) {
  if (Array.isArray(value))
    return `[${value.map(canonical).join(',')}]`;

  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort()
      .map(key => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }

  return JSON.stringify(value);
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

function createDictionarySnapshot(dictionary) {
  assertDictionary(dictionary);

  const copy = JSON.parse(JSON.stringify(dictionary));
  const fingerprint = createHash('sha256')
    .update(canonical(copy))
    .digest('hex');

  return deepFreeze({
    dictionary: copy,
    fingerprint,
    algorithm: 'sha256'
  });
}

function createProvenance({
  dictionaryId,
  dictionaryVersion,
  sourceSystem,
  sourceRecordId,
  collectedAt,
  method,
  dictionaryFingerprint
}) {
  for (const [key, value] of Object.entries({
    dictionaryId,
    dictionaryVersion,
    sourceSystem,
    sourceRecordId,
    dictionaryFingerprint
  })) {
    if (typeof value !== 'string' || !value.trim())
      throw new Error(`PROVENANCE_FIELD_REQUIRED:${key}`);
  }

  if (!/^[a-f0-9]{64}$/.test(dictionaryFingerprint))
    throw new Error('INVALID_DICTIONARY_FINGERPRINT');

  if (collectedAt &&
      Number.isNaN(Date.parse(collectedAt)))
    throw new Error('INVALID_COLLECTION_TIMESTAMP');

  return Object.freeze({
    dictionary_id: dictionaryId,
    dictionary_version: dictionaryVersion,
    dictionary_fingerprint: dictionaryFingerprint,
    source_system: sourceSystem,
    source_record_id: sourceRecordId,
    collected_at: collectedAt || null,
    method: method || null
  });
}

module.exports = {
  createProvenance,
  createDictionarySnapshot,
  canonical
};
