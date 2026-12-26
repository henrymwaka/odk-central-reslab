'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const api = require('../src');

const dictionary = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../examples/agricultural-soil-dictionary.json'),
  'utf8'
));

test('valid soil dictionary is accepted', () => {
  assert.equal(api.validateDictionary(dictionary).valid, true);
});

test('duplicate variable identifiers are rejected', () => {
  const copy = structuredClone(dictionary);
  copy.variables[1].variable_id = copy.variables[0].variable_id;
  assert.equal(api.validateDictionary(copy).valid, false);
});

test('invalid variable identifiers are rejected', () => {
  assert.equal(api.validateVariableId('Soil-pH'), false);
  assert.equal(api.validateVariableId('soil_ph'), true);
});

test('record identifiers are validated', () => {
  assert.equal(api.validateRecordId('RESLAB-2026-0001').valid, true);
  assert.equal(api.validateRecordId('x').valid, false);
});

test('duplicate record identifiers are detected', () => {
  assert.deepEqual(
    api.findDuplicateIdentifiers(['A', 'B', 'A']),
    ['A']
  );
});

test('scientific measurement ranges are enforced', () => {
  const soilPh = dictionary.variables[0];
  assert.equal(api.validateMeasurement(7.2, soilPh).valid, true);
  assert.equal(api.validateMeasurement(15, soilPh).valid, false);
});

test('measurement precision is enforced', () => {
  const soilPh = dictionary.variables[0];
  assert.equal(api.validateMeasurement(7.25, soilPh).valid, false);
});

test('known scientific units are recognized', () => {
  assert.equal(api.validateUnit('cm').valid, true);
  assert.equal(api.validateUnit('unknown_unit').valid, false);
});

test('GPS coordinates are checked', () => {
  assert.equal(api.assessGps({
    latitude: 0.35,
    longitude: 32.58,
    accuracy_m: 5
  }).valid, true);

  assert.equal(api.assessGps({
    latitude: 91,
    longitude: 32.58,
    accuracy_m: 5
  }).valid, false);
});

test('GPS policy can warn without rejecting', () => {
  const result = api.assessGps({
    latitude: 0.35,
    longitude: 32.58,
    accuracy_m: 131
  }, {
    maxAccuracyMeters: 20,
    mode: 'warn'
  });

  assert.equal(result.valid, true);
  assert.ok(result.issues.includes('GPS_ACCURACY_EXCEEDS_POLICY'));
});

test('GPS policy can reject low accuracy', () => {
  const result = api.assessGps({
    latitude: 0.35,
    longitude: 32.58,
    accuracy_m: 131
  }, {
    maxAccuracyMeters: 20,
    mode: 'reject'
  });

  assert.equal(result.valid, false);
});

test('record validation detects missing required values', () => {
  const result = api.validateRecord({
    record_id: 'RESLAB-2026-0001',
    values: {}
  }, dictionary);

  assert.equal(result.valid, false);
});

test('batch validation detects duplicate records', () => {
  const record = {
    record_id: 'RESLAB-2026-0001',
    values: { soil_ph: 7.2, soil_depth: 20 }
  };

  const report = api.validateBatch(
    [record, structuredClone(record)],
    dictionary
  );

  assert.equal(report.total, 2);
  assert.equal(report.passed, 1);
  assert.equal(report.failed, 1);
});

test('provenance records dictionary and source identity', () => {
  const snapshot = api.createDictionarySnapshot(dictionary);

  const result = api.createProvenance({
    dictionaryId: dictionary.dictionary_id,
    dictionaryVersion: dictionary.version,
    dictionaryFingerprint: snapshot.fingerprint,
    sourceSystem: 'ODK Central',
    sourceRecordId: 'RESLAB-2026-0001',
    collectedAt: '2026-12-26T08:00:00Z',
    method: 'ODK Collect'
  });

  assert.equal(result.dictionary_version, '1.0.0');
  assert.equal(result.source_system, 'ODK Central');
  assert.equal(result.dictionary_fingerprint, snapshot.fingerprint);
});

test('export mapping preserves documented columns', () => {
  const csv = api.toCsv([{
    record_id: 'RESLAB-2026-0001',
    values: { soil_ph: 7.2, soil_depth: 20 },
    gps: { latitude: 0.35, longitude: 32.58, accuracy_m: 5 }
  }], dictionary);

  assert.ok(csv.includes('soil_ph'));
  assert.ok(csv.includes('gps_accuracy_m'));
  assert.ok(csv.includes('RESLAB-2026-0001'));
});
