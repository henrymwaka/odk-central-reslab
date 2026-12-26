'use strict';

function createProvenance({
  dictionaryId,
  dictionaryVersion,
  sourceSystem,
  sourceRecordId,
  collectedAt,
  method
}) {
  for (const [key, value] of Object.entries({
    dictionaryId,
    dictionaryVersion,
    sourceSystem,
    sourceRecordId
  })) {
    if (typeof value !== 'string' || !value.trim())
      throw new Error(`PROVENANCE_FIELD_REQUIRED:${key}`);
  }

  if (collectedAt && Number.isNaN(Date.parse(collectedAt)))
    throw new Error('INVALID_COLLECTION_TIMESTAMP');

  return Object.freeze({
    dictionary_id: dictionaryId,
    dictionary_version: dictionaryVersion,
    source_system: sourceSystem,
    source_record_id: sourceRecordId,
    collected_at: collectedAt || null,
    method: method || null
  });
}

module.exports = { createProvenance };
