'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const api = require('../src');

const fixture = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../examples/odk-geojson-feature-collection.json'),
  'utf8'
));

test('ODK FeatureCollection is accepted', () => {
  const report = api.inspectFeatureCollection(fixture);
  assert.equal(report.total, 4);
  assert.equal(report.passed, 4);
});

test('GeoJSON coordinates use longitude latitude ordering', () => {
  assert.deepEqual(api.validateGeometry({
    type: 'Point',
    coordinates: [32.5, 0.3]
  }), []);
});

test('longitude outside range is rejected', () => {
  assert.ok(api.validateGeometry({
    type: 'Point',
    coordinates: [181, 0]
  }).includes('geometry:LONGITUDE_OUT_OF_RANGE'));
});

test('latitude outside range is rejected', () => {
  assert.ok(api.validateGeometry({
    type: 'Point',
    coordinates: [32, 91]
  }).includes('geometry:LATITUDE_OUT_OF_RANGE'));
});

test('non-finite coordinates are rejected', () => {
  assert.ok(api.validateGeometry({
    type: 'Point',
    coordinates: [Infinity, 0]
  }).includes('geometry:NON_FINITE_COORDINATE'));
});

test('three-dimensional coordinates preserve altitude', () => {
  assert.deepEqual(api.validateGeometry({
    type: 'Point',
    coordinates: [32, 0.3, 1150]
  }), []);
});

test('unsupported geometry is rejected', () => {
  assert.ok(api.validateGeometry({
    type: 'CircularString',
    coordinates: []
  }).includes('geometry:UNSUPPORTED_GEOMETRY'));
});

test('LineString requires at least two positions', () => {
  assert.ok(api.validateGeometry({
    type: 'LineString',
    coordinates: [[32, 0.3]]
  }).includes('geometry:INSUFFICIENT_POSITIONS'));
});

test('Polygon rings must close', () => {
  assert.ok(api.validateGeometry({
    type: 'Polygon',
    coordinates: [[
      [32, 0], [33, 0], [33, 1], [32, 1]
    ]]
  }).includes('geometry[0]:RING_NOT_CLOSED'));
});

test('GeometryCollection is recursively validated', () => {
  assert.ok(api.validateGeometry({
    type: 'GeometryCollection',
    geometries: [{
      type: 'Point',
      coordinates: [200, 0]
    }]
  }).includes(
    'geometry.geometries[0]:LONGITUDE_OUT_OF_RANGE'
  ));
});

test('missing GPS accuracy is explicitly identified', () => {
  const report = api.inspectFeatureCollection(fixture);
  assert.equal(report.missing_accuracy, 3);
});

test('provided GPS accuracy is retained', () => {
  const report = api.inspectFeatureCollection(fixture);
  assert.equal(
    report.features[3].accuracy.status,
    'ACCURACY_AVAILABLE'
  );
  assert.equal(report.features[3].accuracy.accuracy_m, 4.5);
});

test('altitude is not mistaken for GPS accuracy', () => {
  const report = api.inspectFeatureCollection(fixture);
  const feature = report.features[3];

  assert.equal(feature.accuracy.accuracy_m, 4.5);
  assert.equal(feature.source_feature.geometry.coordinates[2], 1150);
});

test('missing field path is reported', () => {
  const report = api.inspectFeatureCollection({
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      id: 'TEST-001',
      geometry: { type: 'Point', coordinates: [32, 0] },
      properties: {}
    }]
  });

  assert.ok(report.features[0].issues.includes(
    'FIELD_PATH_NOT_PROVIDED'
  ));
});

test('duplicate submission identifiers are detected', () => {
  const report = api.inspectFeatureCollection({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'DUP-001',
        geometry: { type: 'Point', coordinates: [32, 0] },
        properties: { fieldpath: '/gps' }
      },
      {
        type: 'Feature',
        id: 'DUP-001',
        geometry: { type: 'Point', coordinates: [33, 1] },
        properties: { fieldpath: '/gps' }
      }
    ]
  });

  assert.equal(report.failed, 2);
});

test('GIS export preserves source coordinates', () => {
  const report = api.inspectFeatureCollection(fixture);
  const exported = api.createGisExport(report);

  assert.equal(exported.type, 'FeatureCollection');
  assert.deepEqual(
    exported.features[0].geometry.coordinates,
    fixture.features[0].geometry.coordinates
  );
});

test('GIS export retains quality findings', () => {
  const report = api.inspectFeatureCollection(fixture);
  const exported = api.createGisExport(report);

  assert.equal(
    exported.features[0].properties.accuracy_status,
    'ACCURACY_NOT_PROVIDED'
  );
});

test('empty MultiPoint is classified as invalid', () => {
  const result = api.inspectFeature({
    type: 'Feature',
    id: 'EMPTY-001',
    geometry: { type: 'MultiPoint', coordinates: [] },
    properties: { fieldpath: '/gps' }
  }, 0);

  assert.equal(result.valid, false);
  assert.ok(result.issues.includes('geometry:EMPTY_MULTIPOINT'));
});

test('empty Polygon is classified as invalid', () => {
  const result = api.inspectFeature({
    type: 'Feature',
    id: 'EMPTY-002',
    geometry: { type: 'Polygon', coordinates: [] },
    properties: { fieldpath: '/area' }
  }, 0);

  assert.equal(result.valid, false);
  assert.ok(result.issues.includes('geometry:EMPTY_POLYGON'));
});

test('invalid GeometryCollection structure is rejected', () => {
  const result = api.inspectFeature({
    type: 'Feature',
    id: 'EMPTY-003',
    geometry: {
      type: 'GeometryCollection',
      geometries: 'invalid'
    },
    properties: { fieldpath: '/geometry' }
  }, 0);

  assert.equal(result.valid, false);
});

test('invalid accuracy is reported separately from missing accuracy', () => {
  const result = api.inspectFeature({
    type: 'Feature',
    id: 'ACCURACY-001',
    geometry: { type: 'Point', coordinates: [32, 0.3] },
    properties: {
      fieldpath: '/gps',
      accuracy_m: -5
    }
  }, 0);

  assert.equal(result.valid, false);
  assert.equal(result.accuracy.status, 'ACCURACY_INVALID');
  assert.ok(result.issues.includes('GPS_ACCURACY_INVALID'));
});

test('missing field path and accuracy do not invalidate valid geometry', () => {
  const result = api.inspectFeature({
    type: 'Feature',
    id: 'VALID-001',
    geometry: { type: 'Point', coordinates: [32, 0.3] },
    properties: {}
  }, 0);

  assert.equal(result.valid, true);
  assert.ok(result.issues.includes('FIELD_PATH_NOT_PROVIDED'));
  assert.equal(result.accuracy.status, 'ACCURACY_NOT_PROVIDED');
});
