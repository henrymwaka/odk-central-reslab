'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../src');

const identity = {
  submissionId: 'SUB-R3-001',
  fieldPath: '/visit_group/site_gps',
  revisionId: 'REV-R3-001'
};

test('OData geopoint accuracy is extracted', () => {
  const result = api.normalizeOdataPoint({
    type: 'Point',
    coordinates: [32.5825, 0.3476, 1150],
    properties: { accuracy: 4.5 }
  }, identity);

  assert.equal(result.accuracy_m, 4.5);
  assert.equal(result.latitude, 0.3476);
  assert.equal(result.longitude, 32.5825);
});

test('OData geopoint without accuracy is identified', () => {
  const result = api.normalizeOdataPoint({
    type: 'Point',
    coordinates: [32.5825, 0.3476]
  }, identity);

  assert.equal(result.accuracy_status, 'ACCURACY_NOT_PROVIDED');
});

test('OData sequence retains aligned accuracy array', () => {
  const result = api.normalizeOdataSequence({
    type: 'LineString',
    coordinates: [[32, 0], [33, 1], [34, 2]],
    properties: { accuracies: [4.5, null, 0] }
  }, identity);

  assert.deepEqual(
    result.observations.map(x => x.accuracy_m),
    [4.5, null, 0]
  );
});

test('OData zero accuracy loss is detectable', () => {
  const result = api.normalizeOdataSequence({
    type: 'LineString',
    coordinates: [[32, 0], [33, 1]],
    properties: { accuracies: [null, 5] }
  }, identity);

  assert.equal(
    result.observations[0].accuracy_status,
    'ACCURACY_NOT_PROVIDED'
  );
});

test('OData accuracy array length mismatch is reported', () => {
  const result = api.normalizeOdataSequence({
    type: 'LineString',
    coordinates: [[32, 0], [33, 1]],
    properties: { accuracies: [4.5] }
  }, identity);

  assert.ok(result.issues.includes(
    'ODATA_ACCURACY_ALIGNMENT_MISMATCH'
  ));
});

test('Briefcase geopoint columns recover accuracy', () => {
  const result = api.normalizeBriefcasePoint({
    'site_gps-Latitude': '0.3476',
    'site_gps-Longitude': '32.5825',
    'site_gps-Altitude': '1150',
    'site_gps-Accuracy': '4.5'
  }, 'site_gps', identity);

  assert.equal(result.valid, true);
  assert.equal(result.accuracy_m, 4.5);
});

test('Briefcase preserves zero accuracy', () => {
  const result = api.normalizeBriefcasePoint({
    'site_gps-Latitude': '0.3476',
    'site_gps-Longitude': '32.5825',
    'site_gps-Altitude': '1150',
    'site_gps-Accuracy': '0'
  }, 'site_gps', identity);

  assert.equal(result.valid, true);
  assert.equal(result.accuracy_m, 0);
});

test('Briefcase missing accuracy remains missing', () => {
  const result = api.normalizeBriefcasePoint({
    'site_gps-Latitude': '0.3476',
    'site_gps-Longitude': '32.5825',
    'site_gps-Altitude': '1150',
    'site_gps-Accuracy': ''
  }, 'site_gps', identity);

  assert.equal(result.accuracy_status, 'ACCURACY_NOT_PROVIDED');
});

test('Briefcase coordinate columns are validated', () => {
  const result = api.normalizeBriefcasePoint({
    'site_gps-Latitude': '91',
    'site_gps-Longitude': '32',
    'site_gps-Accuracy': '4'
  }, 'site_gps', identity);

  assert.equal(result.valid, false);
});

test('Coordinate comparison identifies equal observations', () => {
  const result = api.compareCoordinates({
    latitude: 0.3476,
    longitude: 32.5825,
    altitude: 1150
  }, {
    latitude: 0.3476,
    longitude: 32.5825,
    altitude: 1150
  });

  assert.equal(result.status, 'COORDINATES_MATCH');
});

test('Coordinate comparison identifies mismatches', () => {
  const result = api.compareCoordinates({
    latitude: 0.3476,
    longitude: 32.5825
  }, {
    latitude: 0.35,
    longitude: 32.6
  });

  assert.equal(result.status, 'COORDINATE_MISMATCH');
});

test('Cross-source matching requires identical provenance', () => {
  const result = api.reconcileGpsSources({
    xml: {
      source: 'xml',
      identity,
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: 4.5,
      accuracy_status: 'ACCURACY_AVAILABLE'
    },
    briefcase: {
      source: 'briefcase',
      identity: { ...identity, submissionId: 'OTHER' },
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: 4.5,
      accuracy_status: 'ACCURACY_AVAILABLE'
    }
  });

  assert.equal(result.status, 'IDENTITY_UNRESOLVED');
});

test('Cross-source matching identifies accuracy loss', () => {
  const result = api.reconcileGpsSources({
    xml: {
      source: 'xml',
      identity,
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: 4.5,
      accuracy_status: 'ACCURACY_AVAILABLE'
    },
    odata: {
      source: 'odata',
      identity,
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: null,
      accuracy_status: 'ACCURACY_NOT_PROVIDED'
    }
  });

  assert.equal(result.status, 'ACCURACY_LOST');
});

test('Cross-source matching identifies accuracy conflicts', () => {
  const result = api.reconcileGpsSources({
    xml: {
      source: 'xml',
      identity,
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: 4.5,
      accuracy_status: 'ACCURACY_AVAILABLE'
    },
    briefcase: {
      source: 'briefcase',
      identity,
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: 9,
      accuracy_status: 'ACCURACY_AVAILABLE'
    }
  });

  assert.equal(result.status, 'ACCURACY_CONFLICT');
});

test('Cross-source matching detects coordinate changes', () => {
  const result = api.reconcileGpsSources({
    xml: {
      source: 'xml',
      identity,
      latitude: 0.3476,
      longitude: 32.5825,
      accuracy_m: 4.5,
      accuracy_status: 'ACCURACY_AVAILABLE'
    },
    briefcase: {
      source: 'briefcase',
      identity,
      latitude: 0.35,
      longitude: 32.6,
      accuracy_m: 4.5,
      accuracy_status: 'ACCURACY_AVAILABLE'
    }
  });

  assert.equal(result.status, 'COORDINATE_MISMATCH');
});

test('Missing sources are reported', () => {
  const result = api.reconcileGpsSources({
    xml: {
      source: 'xml',
      identity
    }
  });

  assert.equal(result.status, 'SOURCE_MISSING');
});

test('Audit report includes deterministic evidence fingerprint', () => {
  const report = api.createGpsReconciliationReport([
    { status: 'CONSISTENT' },
    { status: 'ACCURACY_LOST' }
  ]);

  assert.equal(report.total, 2);
  assert.equal(report.sha256.length, 64);
  assert.equal(report.counts.CONSISTENT, 1);
  assert.equal(report.counts.ACCURACY_LOST, 1);
});

test('original XML zero accuracy lost by OData is detected', () => {
  const identity = {
    submissionId: 'SUB-ZERO-LOSS',
    fieldPath: '/survey_route',
    revisionId: 'REV-ZERO-LOSS',
    repeatContext: []
  };

  const originalXml = api.parseOdkGeoSequence(
    '0.3476 32.5825 1150 0; 0.3480 32.5830 1152 5',
    'geotrace'
  );

  const odata = api.normalizeOdataSequence({
    type: 'LineString',
    coordinates: [
      [32.5825, 0.3476, 1150],
      [32.5830, 0.3480, 1152]
    ],
    properties: {
      accuracies: [null, 5]
    }
  }, identity);

  assert.equal(originalXml.valid, true);
  assert.equal(originalXml.accuracies[0], 0);

  assert.equal(odata.observations[0].accuracy_m, null);
  assert.equal(
    odata.observations[0].accuracy_status,
    'ACCURACY_NOT_PROVIDED'
  );

  const result = api.reconcileGpsSources({
    xml: {
      source: 'submission-xml',
      identity,
      latitude: originalXml.coordinates[0][1],
      longitude: originalXml.coordinates[0][0],
      altitude: originalXml.coordinates[0][2],
      accuracy_m: originalXml.accuracies[0],
      accuracy_status: 'ACCURACY_AVAILABLE'
    },
    odata: {
      source: 'odk-odata',
      identity,
      latitude: odata.observations[0].latitude,
      longitude: odata.observations[0].longitude,
      altitude: odata.observations[0].altitude,
      accuracy_m: odata.observations[0].accuracy_m,
      accuracy_status: odata.observations[0].accuracy_status
    }
  });

  assert.equal(result.status, 'ACCURACY_LOST');
});

test('Briefcase geotrace preserves four-component vertex accuracy', () => {
  const result = api.normalizeBriefcaseSequence(
    '0.3476 32.5825 1150 0;0.3480 32.5830 1152 5',
    'geotrace',
    {
      submissionId: 'SUB-BRIEFCASE-001',
      fieldPath: '/survey_route',
      revisionId: 'REV-BRIEFCASE-001'
    }
  );

  assert.equal(result.valid, true);
  assert.deepEqual(result.accuracies, [0, 5]);
  assert.equal(result.accuracy_available_count, 2);
});

test('Briefcase geoshape preserves accuracy for every vertex', () => {
  const result = api.normalizeBriefcaseSequence(
    '0.347 32.582 1150 0;0.347 32.584 1151 5;0.349 32.584 1152 6;0.347 32.582 1150 0',
    'geoshape',
    {
      submissionId: 'SUB-SHAPE-001',
      fieldPath: '/survey_area',
      revisionId: 'REV-SHAPE-001'
    }
  );

  assert.equal(result.valid, true);
  assert.deepEqual(result.accuracies, [0, 5, 6, 0]);
  assert.equal(result.accuracy_available_count, 4);
});

test('Briefcase sequence preserves missing accuracy positions', () => {
  const result = api.normalizeBriefcaseSequence(
    '0.3476 32.5825 1150 4.5;0.3480 32.5830 1152;0.3490 32.5840 1154 0',
    'geotrace',
    {
      submissionId: 'SUB-TRACE-002',
      fieldPath: '/survey_route',
      revisionId: 'REV-TRACE-002'
    }
  );

  assert.equal(result.valid, true);
  assert.deepEqual(result.accuracies, [4.5, null, 0]);
  assert.equal(result.accuracy_missing_count, 1);
});

test('Briefcase geoshape rejects an unclosed ring', () => {
  const result = api.normalizeBriefcaseSequence(
    '0 32 1 4;0 33 1 4;1 33 1 4;1 32 1 4',
    'geoshape',
    {
      submissionId: 'SUB-SHAPE-002',
      fieldPath: '/survey_area',
      revisionId: 'REV-SHAPE-002'
    }
  );

  assert.equal(result.valid, false);
});

test('identical reconciliation evidence produces identical report fingerprints', () => {
  const results = [
    { status: 'CONSISTENT', accuracy: 4.5 },
    { status: 'ACCURACY_LOST', accuracy: null }
  ];

  const first = api.createGpsReconciliationReport(results, {
    generatedAt: '2026-12-26T00:00:00.000Z'
  });

  const second = api.createGpsReconciliationReport(results, {
    generatedAt: '2026-12-27T00:00:00.000Z'
  });

  assert.equal(first.sha256, second.sha256);
  assert.notEqual(first.generated_at, second.generated_at);
});

test('Briefcase geotrace accepts upstream terminal semicolon', () => {
  const result = api.normalizeBriefcaseSequence(
    '43.314926 -1.9869713 71.8 10.0;43.3149258 -1.9869694 71.8 10.0;43.3149258 -1.9869694 71.8 10.0;',
    'geotrace',
    {
      submissionId: 'SUB-UPSTREAM-TRACE',
      fieldPath: '/some_geotrace',
      revisionId: 'REV-UPSTREAM-TRACE'
    }
  );

  assert.equal(result.valid, true);
  assert.equal(result.point_count, 3);
  assert.deepEqual(result.accuracies, [10, 10, 10]);
});

test('Briefcase geoshape accepts upstream terminal semicolon', () => {
  const result = api.normalizeBriefcaseSequence(
    '43.31513313655808 -1.9863833114504814 0 0;43.31552832470026 -1.987161487340927 0 0;43.315044828733015 -1.9877894595265388 0 0;43.31459255404834 -1.9869402050971987 0 0;43.31513313655808 -1.9863833114504814 0 0;',
    'geoshape',
    {
      submissionId: 'SUB-UPSTREAM-SHAPE',
      fieldPath: '/some_geoshape',
      revisionId: 'REV-UPSTREAM-SHAPE'
    }
  );

  assert.equal(result.valid, true);
  assert.equal(result.point_count, 5);
  assert.deepEqual(result.accuracies, [0, 0, 0, 0, 0]);
});

test('interior empty Briefcase sequence segments remain invalid', () => {
  const result = api.normalizeBriefcaseSequence(
    '0.3476 32.5825 1150 4.5;;0.3480 32.5830 1152 5',
    'geotrace',
    {
      submissionId: 'SUB-EMPTY-SEGMENT',
      fieldPath: '/survey_route',
      revisionId: 'REV-EMPTY-SEGMENT'
    }
  );

  assert.equal(result.valid, false);
});
