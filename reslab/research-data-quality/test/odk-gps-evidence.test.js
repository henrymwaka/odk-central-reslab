'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const api = require('../src');

test('two-component geopoint preserves missing altitude and accuracy', () => {
  const result = api.parseOdkGeopoint('0.3476 32.5825');

  assert.equal(result.valid, true);
  assert.equal(result.altitude, null);
  assert.equal(result.accuracy_m, null);
  assert.deepEqual(result.geojson_coordinates, [32.5825, 0.3476]);
});

test('three-component geopoint preserves altitude', () => {
  const result = api.parseOdkGeopoint('0.3476 32.5825 1150');

  assert.equal(result.altitude, 1150);
  assert.equal(result.accuracy_status, 'ACCURACY_NOT_PROVIDED');
});

test('four-component geopoint recovers accuracy', () => {
  const result = api.parseOdkGeopoint('0.3476 32.5825 1150 4.5');

  assert.equal(result.valid, true);
  assert.equal(result.accuracy_m, 4.5);
  assert.deepEqual(result.geojson_coordinates, [32.5825, 0.3476, 1150]);
});

test('zero accuracy remains a valid numeric observation', () => {
  const result = api.parseOdkGeopoint('0.3476 32.5825 1150 0');

  assert.equal(result.valid, true);
  assert.equal(result.accuracy_m, 0);
  assert.equal(result.accuracy_status, 'ACCURACY_AVAILABLE');
});

test('negative accuracy is rejected', () => {
  const result = api.parseOdkGeopoint('0.3476 32.5825 1150 -1');

  assert.equal(result.valid, false);
  assert.ok(result.issues.includes('ACCURACY_NEGATIVE'));
});

test('malformed numeric tokens are rejected completely', () => {
  const result = api.parseOdkGeopoint('0.3476 32.5825 1150 4.5abc');

  assert.equal(result.valid, false);
  assert.ok(result.issues.includes('GEOPOINT_COMPONENT_NOT_NUMERIC'));
});

test('out-of-range latitude is rejected', () => {
  assert.equal(
    api.parseOdkGeopoint('91 32 10 4').valid,
    false
  );
});

test('out-of-range longitude is rejected', () => {
  assert.equal(
    api.parseOdkGeopoint('0 181 10 4').valid,
    false
  );
});

test('component counts outside two through four are rejected', () => {
  assert.equal(api.parseOdkGeopoint('1').valid, false);
  assert.equal(api.parseOdkGeopoint('1 2 3 4 5').valid, false);
});

test('scientific numeric notation is accepted', () => {
  const result = api.parseOdkGeopoint('3.476e-1 3.25825e1 1.15e3 4.5');

  assert.equal(result.valid, true);
  assert.equal(result.altitude, 1150);
});

test('empty geopoint is rejected', () => {
  assert.equal(api.parseOdkGeopoint('').valid, false);
});

test('geotrace accuracy remains aligned with coordinates', () => {
  const result = api.parseOdkGeoSequence(
    '0.3476 32.5825 1150 4.5; 0.3480 32.5830 1152 5.0; 0.3490 32.5840 1154 0',
    'geotrace'
  );

  assert.equal(result.valid, true);
  assert.deepEqual(result.accuracies, [4.5, 5, 0]);
  assert.equal(result.accuracy_available_count, 3);
});

test('geoshape accuracy remains aligned with vertices', () => {
  const result = api.parseOdkGeoSequence(
    '0.347 32.582 1150 4; 0.347 32.584 1151 5; 0.349 32.584 1152 6; 0.347 32.582 1150 4',
    'geoshape'
  );

  assert.equal(result.valid, true);
  assert.equal(result.point_count, 4);
  assert.deepEqual(result.accuracies, [4, 5, 6, 4]);
});

test('mixed missing accuracy retains positional alignment', () => {
  const result = api.parseOdkGeoSequence(
    '0.3476 32.5825 1150 4.5; 0.3480 32.5830 1152; 0.3490 32.5840 1154 0',
    'geotrace'
  );

  assert.equal(result.valid, true);
  assert.deepEqual(result.accuracies, [4.5, null, 0]);
  assert.equal(result.accuracy_missing_count, 1);
});

test('invalid point invalidates a geo sequence', () => {
  const result = api.parseOdkGeoSequence(
    '0.3476 32.5825 1150 4.5; 91 32 10 5',
    'geotrace'
  );

  assert.equal(result.valid, false);
});

test('empty sequence segments are rejected', () => {
  const result = api.parseOdkGeoSequence(
    '0.3476 32.5825 1150 4.5;;0.349 32.584 1154 0',
    'geotrace'
  );

  assert.equal(result.valid, false);
});

test('unsupported ODK sequence type is rejected', () => {
  assert.equal(
    api.parseOdkGeoSequence('1 2;3 4', 'geopoint').valid,
    false
  );
});

test('accuracy normalizer preserves zero', () => {
  const result = api.normalizeAccuracy(0, 'odk-odata');

  assert.equal(result.valid, true);
  assert.equal(result.value, 0);
});

test('missing accuracy is distinct from invalid accuracy', () => {
  assert.equal(
    api.normalizeAccuracy(null, 'xml').status,
    'ACCURACY_NOT_PROVIDED'
  );

  assert.equal(
    api.normalizeAccuracy(-1, 'xml').status,
    'ACCURACY_INVALID'
  );
});

test('accuracy arrays retain null positions', () => {
  const result = api.normalizeAccuracyArray(
    [4.5, null, 0],
    'odk-odata'
  );

  assert.equal(result.count, 3);
  assert.equal(result.available, 2);
  assert.equal(result.missing, 1);
  assert.equal(result.values[2].value, 0);
});

test('XML and OData accuracy evidence can be reconciled', () => {
  const result = api.reconcileGpsEvidence([
    { source: 'submission-xml', value: 4.5, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } },
    { source: 'odk-odata', value: 4.5, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } }
  ]);

  assert.equal(result.status, 'ACCURACY_RECOVERED');
  assert.equal(result.value, 4.5);
});

test('conflicting accuracy evidence is not silently resolved', () => {
  const result = api.reconcileGpsEvidence([
    { source: 'submission-xml', value: 4.5, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } },
    { source: 'odk-odata', value: 8, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } }
  ]);

  assert.equal(result.status, 'ACCURACY_CONFLICT');
  assert.equal(result.value, null);
});

test('reconciliation supports explicit numeric tolerance', () => {
  const result = api.reconcileGpsEvidence([
    { source: 'submission-xml', value: 4.5, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } },
    { source: 'odk-odata', value: 4.6, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } }
  ], { toleranceMeters: 0.2 });

  assert.equal(result.status, 'ACCURACY_RECOVERED');
});

test('reconciliation rejects invalid tolerance', () => {
  assert.throws(() => api.reconcileGpsEvidence([], {
    toleranceMeters: -1
  }));
});

test('all-invalid evidence is reported as invalid', () => {
  const result = api.reconcileGpsEvidence([
    { source: 'submission-xml', value: -1, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } },
    { source: 'odk-odata', value: NaN, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } }
  ]);

  assert.equal(result.status, 'ACCURACY_INVALID');
});

test('all-missing evidence is reported as not provided', () => {
  const result = api.reconcileGpsEvidence([
    { source: 'submission-xml', value: null, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } },
    { source: 'odk-odata', value: null, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } }
  ]);

  assert.equal(result.status, 'ACCURACY_NOT_PROVIDED');
});

test('partial evidence retains missing source information', () => {
  const result = api.reconcileGpsEvidence([
    { source: 'submission-xml', value: 4.5, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } },
    { source: 'odk-odata', value: null, identity: {
      submissionId: 'SUB-001',
      fieldPath: '/location',
      revisionId: 'REV-001'
    } }
  ]);

  assert.equal(result.status, 'ACCURACY_RECOVERED');
  assert.ok(result.issues.includes(
    'SOME_SOURCES_DID_NOT_PROVIDE_ACCURACY'
  ));
});

test('geoshape requires at least four positions', () => {
  const result = api.parseOdkGeoSequence(
    '0 32 1 4; 0 33 1 4; 1 33 1 4',
    'geoshape'
  );

  assert.equal(result.valid, false);
});

test('geoshape requires a closed ring', () => {
  const result = api.parseOdkGeoSequence(
    '0 32 1 4; 0 33 1 4; 1 33 1 4; 1 32 1 4',
    'geoshape'
  );

  assert.equal(result.valid, false);
  assert.ok(result.issues.some(i =>
    i.codes?.includes('GEOSHAPE_RING_NOT_CLOSED')
  ));
});

test('geoshape accepts a closed ring', () => {
  const result = api.parseOdkGeoSequence(
    '0 32 1 4; 0 33 1 4; 1 33 1 4; 0 32 1 4',
    'geoshape'
  );

  assert.equal(result.valid, true);
});

test('reconciliation requires matching source identity', () => {
  const result = api.reconcileGpsEvidence([
    {
      source: 'xml',
      value: 4.5,
      identity: {
        submissionId: 'SUB-001',
        fieldPath: '/location',
        revisionId: 'REV-001'
      }
    },
    {
      source: 'odata',
      value: 4.5,
      identity: {
        submissionId: 'SUB-002',
        fieldPath: '/location',
        revisionId: 'REV-001'
      }
    }
  ]);

  assert.equal(result.status, 'SOURCE_VERSION_UNRESOLVED');
  assert.equal(result.value, null);
});

test('reconciliation rejects missing revision identity', () => {
  const result = api.reconcileGpsEvidence([
    {
      source: 'xml',
      value: 4.5,
      identity: {
        submissionId: 'SUB-001',
        fieldPath: '/location'
      }
    }
  ]);

  assert.equal(result.status, 'SOURCE_VERSION_UNRESOLVED');
});

test('reconciliation distinguishes repeat observations', () => {
  const result = api.reconcileGpsEvidence([
    {
      source: 'xml',
      value: 4.5,
      identity: {
        submissionId: 'SUB-001',
        fieldPath: '/location',
        revisionId: 'REV-001',
        repeatIndex: 0
      }
    },
    {
      source: 'odata',
      value: 4.5,
      identity: {
        submissionId: 'SUB-001',
        fieldPath: '/location',
        revisionId: 'REV-001',
        repeatIndex: 1
      }
    }
  ]);

  assert.equal(result.status, 'SOURCE_VERSION_UNRESOLVED');
});

test('zero accuracy is preserved during matched reconciliation', () => {
  const identity = {
    submissionId: 'SUB-ZERO',
    fieldPath: '/location',
    revisionId: 'REV-001'
  };

  const result = api.reconcileGpsEvidence([
    { source: 'xml', value: 0, identity },
    { source: 'odata', value: 0, identity }
  ]);

  assert.equal(result.status, 'ACCURACY_RECOVERED');
  assert.equal(result.value, 0);
});
