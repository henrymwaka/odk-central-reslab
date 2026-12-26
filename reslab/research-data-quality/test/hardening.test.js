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

test('published JSON Schema is actually executed', () => {
  const copy = structuredClone(dictionary);
  copy.unexpected = true;
  assert.equal(api.validateDictionary(copy).valid, false);
});

test('schema rejects malformed versions', () => {
  const copy = structuredClone(dictionary);
  copy.version = '1.0';
  assert.equal(api.validateDictionary(copy).valid, false);
});

test('dictionary rejects invalid numeric ranges', () => {
  const copy = structuredClone(dictionary);
  copy.variables[0].validation = { minimum: 14, maximum: 2 };
  assert.equal(api.validateDictionary(copy).valid, false);
});

test('integer values must actually be integers', () => {
  const result = api.validateValue(3.5, {
    data_type: 'integer',
    validation: {}
  });
  assert.equal(result.valid, false);
});

test('numeric strings are not accepted as measurements', () => {
  assert.equal(api.validateValue('7.2', {
    data_type: 'decimal'
  }).valid, false);
});

test('invalid calendar dates are rejected', () => {
  assert.equal(api.validateValue('2026-02-30', {
    data_type: 'date'
  }).valid, false);
});

test('unknown choices are rejected', () => {
  assert.equal(api.validateValue('unknown', {
    data_type: 'choice',
    choices: ['yes', 'no']
  }).valid, false);
});

test('missing required values are rejected', () => {
  assert.equal(api.validateValue(null, {
    data_type: 'string',
    required: true
  }).valid, false);
});

test('invalid GPS policy mode is reported', () => {
  const result = api.assessGps({
    latitude: 0,
    longitude: 32,
    accuracy_m: 5
  }, { mode: 'ignore' });

  assert.equal(result.valid, false);
});

test('missing GPS accuracy is reported', () => {
  const result = api.assessGps({
    latitude: 0,
    longitude: 32
  });

  assert.ok(result.issues.includes('INVALID_GPS_ACCURACY'));
});

test('invalid GPS threshold is reported', () => {
  const result = api.assessGps({
    latitude: 0,
    longitude: 32,
    accuracy_m: 5
  }, { maxAccuracyMeters: -1 });

  assert.equal(result.valid, false);
});

test('dictionary snapshot is immutable', () => {
  const snapshot = api.createDictionarySnapshot(dictionary);

  assert.equal(Object.isFrozen(snapshot), true);
  assert.equal(Object.isFrozen(snapshot.dictionary), true);
  assert.equal(snapshot.fingerprint.length, 64);
});

test('dictionary fingerprints are independent of object key order', () => {
  const first = api.createDictionarySnapshot(dictionary);
  const reversed = Object.fromEntries(
    Object.entries(dictionary).reverse()
  );
  const second = api.createDictionarySnapshot(reversed);

  assert.equal(first.fingerprint, second.fingerprint);
});

test('changed dictionary produces a different fingerprint', () => {
  const copy = structuredClone(dictionary);
  copy.title += ' revised';

  assert.notEqual(
    api.createDictionarySnapshot(dictionary).fingerprint,
    api.createDictionarySnapshot(copy).fingerprint
  );
});

test('provenance requires a valid SHA256 fingerprint', () => {
  assert.throws(() => api.createProvenance({
    dictionaryId: dictionary.dictionary_id,
    dictionaryVersion: dictionary.version,
    sourceSystem: 'ODK Central',
    sourceRecordId: 'RESLAB-001',
    dictionaryFingerprint: 'invalid'
  }));
});

test('CSV text fields neutralize formula injection', () => {
  const result = api.csvCell('=HYPERLINK("bad")', true);
  assert.ok(result.startsWith('"\'='));
});

test('negative numeric scientific values remain numeric', () => {
  assert.equal(api.csvCell(-12.5, false), '-12.5');
});

test('CSV escapes embedded quotes and delimiters', () => {
  assert.equal(api.csvCell('soil, "sample"', true),
    '"soil, ""sample"""');
});

test('batch reports warnings separately from errors', () => {
  const record = {
    record_id: 'RESLAB-2026-001',
    values: { soil_ph: 7.2, soil_depth: 20 },
    gps: { latitude: 0.3, longitude: 32, accuracy_m: 131 }
  };

  const result = api.validateBatch([record], dictionary, {
    gps: { maxAccuracyMeters: 20, mode: 'warn' }
  });

  assert.equal(result.passed, 1);
  assert.equal(result.warning_count, 1);
});

test('invalid date returns an explicit validation issue', () => {
  const result = api.validateValue('2026-02-30', {
    data_type: 'date'
  });

  assert.equal(result.valid, false);
  assert.deepEqual(result.issues, ['INVALID_DATE']);
});

test('invalid choice returns an explicit validation issue', () => {
  const result = api.validateValue('unknown', {
    data_type: 'choice',
    choices: ['yes', 'no']
  });

  assert.equal(result.valid, false);
  assert.deepEqual(result.issues, ['CHOICE_NOT_ALLOWED']);
});

test('valid choice produces no validation issues', () => {
  const result = api.validateValue('yes', {
    data_type: 'choice',
    choices: ['yes', 'no']
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.issues, []);
});

test('invalid boolean returns an explicit validation issue', () => {
  const result = api.validateValue('true', {
    data_type: 'boolean'
  });

  assert.equal(result.valid, false);
  assert.deepEqual(result.issues, ['BOOLEAN_REQUIRED']);
});

test('valid boolean produces no validation issues', () => {
  const result = api.validateValue(true, {
    data_type: 'boolean'
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.issues, []);
});

test('required dictionary geopoint is enforced', () => {
  const copy = structuredClone(dictionary);
  copy.variables.push({
    variable_id: 'site_location',
    label: 'Site location',
    definition: 'Geographic location of the research site.',
    data_type: 'geopoint',
    required: true
  });

  const result = api.validateRecord({
    record_id: 'RESLAB-2026-002',
    values: { soil_ph: 7.2, soil_depth: 20 }
  }, copy);

  assert.equal(result.valid, false);
  assert.ok(result.issues.some(i =>
    i.field === 'site_location' &&
    i.code === 'REQUIRED_VALUE_MISSING'
  ));
});

test('dictionary geopoint applies warning GPS policy', () => {
  const copy = structuredClone(dictionary);
  copy.variables.push({
    variable_id: 'site_location',
    label: 'Site location',
    definition: 'Geographic location of the research site.',
    data_type: 'geopoint',
    required: true
  });

  const result = api.validateRecord({
    record_id: 'RESLAB-2026-003',
    values: {
      soil_ph: 7.2,
      soil_depth: 20,
      site_location: {
        latitude: 0.3,
        longitude: 32,
        accuracy_m: 131
      }
    }
  }, copy, {
    gps: { maxAccuracyMeters: 20, mode: 'warn' }
  });

  assert.equal(result.valid, true);
  assert.ok(result.issues.some(i =>
    i.code === 'GPS_ACCURACY_EXCEEDS_POLICY' &&
    i.severity === 'warning'
  ));
});

test('dictionary geopoint rejects invalid coordinates', () => {
  const copy = structuredClone(dictionary);
  copy.variables.push({
    variable_id: 'site_location',
    label: 'Site location',
    definition: 'Geographic location of the research site.',
    data_type: 'geopoint',
    required: true
  });

  const result = api.validateRecord({
    record_id: 'RESLAB-2026-004',
    values: {
      soil_ph: 7.2,
      soil_depth: 20,
      site_location: {
        latitude: 91,
        longitude: 32,
        accuracy_m: 5
      }
    }
  }, copy);

  assert.equal(result.valid, false);
});

test('dictionary allowed values are enforced', () => {
  const copy = structuredClone(dictionary);
  copy.variables.push({
    variable_id: 'soil_condition',
    label: 'Soil condition',
    definition: 'Classification of the observed soil condition.',
    data_type: 'string',
    required: true,
    validation: {
      allowed_values: ['dry', 'moist', 'wet']
    }
  });

  const result = api.validateRecord({
    record_id: 'RESLAB-2026-005',
    values: {
      soil_ph: 7.2,
      soil_depth: 20,
      soil_condition: 'unknown'
    }
  }, copy);

  assert.equal(result.valid, false);
  assert.ok(result.issues.some(i =>
    i.code === 'VALUE_NOT_ALLOWED'
  ));
});
