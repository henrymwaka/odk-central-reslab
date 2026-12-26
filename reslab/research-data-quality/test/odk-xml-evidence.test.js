'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const api = require('../src');

const fixture = name => fs.readFileSync(
  path.join(__dirname, '../examples/odk-xml-evidence-fixtures', name),
  'utf8'
);

const metadata = {
  submissionId: 1,
  submissionDefId: 10,
  formDefId: 1,
  schemaId: 1,
  instanceId: 'uuid:SYNTHETIC-001',
  current: true,
  createdAt: '2026-12-26T10:00:00Z'
};

const structuralFields = [
  { path: '/visit_group', type: 'structure' },
  { path: '/visit_group/site_gps', type: 'geopoint' }
];

test('extracts geopoint from structural group', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('structural.xml'),
    formFields: structuralFields
  });

  assert.equal(result.total_geopoints, 1);
  assert.equal(result.passed, 1);
  assert.equal(result.observations[0].parsed.accuracy_m, 4.5);
});

test('preserves source XML fingerprint', () => {
  const xml = fixture('structural.xml');

  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml,
    formFields: structuralFields
  });

  assert.equal(result.xml_sha256, api.sha256(xml));
  assert.equal(result.xml_sha256.length, 64);
});

test('records exact submission revision identity', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('structural.xml'),
    formFields: structuralFields
  });

  const observation = result.observations[0];

  assert.equal(observation.identity.submissionId, '1');
  assert.equal(observation.identity.revisionId, '10');
  assert.equal(observation.identity.fieldPath, '/visit_group/site_gps');
});

test('namespace prefixes are removed from field paths', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('namespaced.xml'),
    formFields: structuralFields
  });

  assert.equal(result.total_geopoints, 1);
  assert.equal(
    result.observations[0].field_path,
    '/visit_group/site_gps'
  );
});

test('extracts nested repeat observations independently', () => {
  const fields = [
    { path: '/observations', type: 'repeat' },
    { path: '/observations/observation', type: 'repeat' },
    { path: '/observations/observation/site_gps', type: 'geopoint' }
  ];

  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('repeats.xml'),
    formFields: fields
  });

  assert.equal(result.total_geopoints, 3);

  assert.deepEqual(
    result.observations.map(x =>
      x.identity.repeatContext.at(-1).index
    ),
    [0, 1, 2]
  );
});

test('repeat identities distinguish observations', () => {
  const fields = [
    { path: '/observations', type: 'repeat' },
    { path: '/observations/observation', type: 'repeat' },
    { path: '/observations/observation/site_gps', type: 'geopoint' }
  ];

  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('repeats.xml'),
    formFields: fields
  });

  assert.notDeepEqual(
    result.observations[0].identity.repeatContext,
    result.observations[1].identity.repeatContext
  );
});

test('zero accuracy survives XML extraction', () => {
  const fields = [
    { path: '/observations', type: 'repeat' },
    { path: '/observations/observation', type: 'repeat' },
    { path: '/observations/observation/site_gps', type: 'geopoint' }
  ];

  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('repeats.xml'),
    formFields: fields
  });

  assert.equal(result.observations[1].parsed.accuracy_m, 0);
});

test('missing accuracy is retained as missing', () => {
  const fields = [
    { path: '/observations', type: 'repeat' },
    { path: '/observations/observation', type: 'repeat' },
    { path: '/observations/observation/site_gps', type: 'geopoint' }
  ];

  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('repeats.xml'),
    formFields: fields
  });

  assert.equal(
    result.observations[2].parsed.accuracy_status,
    'ACCURACY_NOT_PROVIDED'
  );
});

test('revision identity is mandatory', () => {
  assert.throws(() => api.extractOdkGpsEvidence({
    xml: fixture('structural.xml'),
    formFields: structuralFields
  }), /REVISION_IDENTITY_REQUIRED/);
});

test('empty XML is rejected', () => {
  assert.throws(() => api.extractOdkGpsEvidence({
    ...metadata,
    xml: '',
    formFields: structuralFields
  }), /SUBMISSION_XML_REQUIRED/);
});

test('missing geopoint values produce zero observations', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: '<data><visit_group><site_name>Test</site_name></visit_group></data>',
    formFields: structuralFields
  });

  assert.equal(result.total_geopoints, 0);
});

test('nested repeat context participates in evidence identity', () => {
  const a = {
    submissionId: '1',
    fieldPath: '/observations/gps',
    revisionId: '10',
    repeatContext: [
      { path: '/observations', index: 0 },
      { path: '/observations/observation', index: 1 }
    ]
  };

  const b = {
    ...a,
    repeatContext: [
      { path: '/observations', index: 0 },
      { path: '/observations/observation', index: 2 }
    ]
  };

  const result = api.reconcileGpsEvidence([
    { source: 'xml', value: 4.5, identity: a },
    { source: 'odata', value: 4.5, identity: b }
  ]);

  assert.equal(result.status, 'SOURCE_VERSION_UNRESOLVED');
});

test('matching nested repeat contexts can be reconciled', () => {
  const identity = {
    submissionId: '1',
    fieldPath: '/observations/gps',
    revisionId: '10',
    repeatContext: [
      { path: '/observations', index: 0 },
      { path: '/observations/observation', index: 1 }
    ]
  };

  const result = api.reconcileGpsEvidence([
    { source: 'xml', value: 4.5, identity },
    { source: 'odata', value: 4.5, identity }
  ]);

  assert.equal(result.status, 'ACCURACY_RECOVERED');
});

test('XML instance ID must match database identity', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: fixture('structural.xml'),
    formFields: structuralFields
  });

  assert.equal(result.xml_instance_id_match, true);
  assert.equal(result.valid, true);
});

test('mismatched XML instance ID invalidates extraction', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    instanceId: 'uuid:WRONG-IDENTITY',
    xml: fixture('structural.xml'),
    formFields: structuralFields
  });

  assert.equal(result.xml_instance_id_match, false);
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('XML_INSTANCE_ID_MISMATCH'));
});

test('missing XML instance ID invalidates extraction', () => {
  const result = api.extractOdkGpsEvidence({
    ...metadata,
    xml: '<data><visit_group><site_gps>0.3 32 10 4</site_gps></visit_group></data>',
    formFields: structuralFields
  });

  assert.equal(result.xml_instance_id_match, false);
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('XML_INSTANCE_ID_MISSING'));
});
