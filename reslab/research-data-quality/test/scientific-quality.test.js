'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../src');

function observation(id, latitude, longitude, accuracy, extra = {}) {
  return {
    identity: {
      submissionId: id,
      fieldPath: '/visit_group/site_gps',
      revisionId: `REV-${id}`,
      repeatContext: []
    },
    latitude,
    longitude,
    altitude: 1150,
    accuracy_m: accuracy,
    accuracy_status: accuracy === null
      ? 'ACCURACY_NOT_PROVIDED'
      : 'ACCURACY_AVAILABLE',
    ...extra
  };
}

test('quality summary counts observations', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 0.3, 32.5, 4),
    observation('B', 0.4, 32.6, 8)
  ]);

  assert.equal(result.total_observations, 2);
  assert.equal(result.valid_observations, 2);
  assert.equal(result.gps_coverage_percent, 100);
});

test('accuracy median is calculated correctly', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 0.3, 32.5, 2),
    observation('B', 0.4, 32.6, 4),
    observation('C', 0.5, 32.7, 8)
  ]);

  assert.equal(result.accuracy.median, 4);
});

test('accuracy zero is preserved', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 0.3, 32.5, 0)
  ]);

  assert.equal(result.accuracy.available, 1);
  assert.equal(result.accuracy.minimum, 0);
  assert.equal(result.accuracy.bands.excellent, 1);
});

test('missing accuracy differs from zero', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 0.3, 32.5, 0),
    observation('B', 0.4, 32.6, null)
  ]);

  assert.equal(result.accuracy.available, 1);
  assert.equal(result.accuracy.missing, 1);
});

test('empty dataset has null coverage', () => {
  const result = api.summarizeGpsQuality([]);

  assert.equal(result.total_observations, 0);
  assert.equal(result.gps_coverage_percent, null);
});

test('invalid latitude is excluded', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 91, 32.5, 4)
  ]);

  assert.equal(result.valid_observations, 0);
  assert.equal(result.invalid_observations, 1);
});

test('accuracy policy is configurable', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 0.3, 32.5, 6)
  ], {
    accuracyBands: {
      excellent: 2,
      good: 5,
      acceptable: 10
    }
  });

  assert.equal(result.accuracy.bands.acceptable, 1);
});

test('invalid accuracy bands are rejected', () => {
  assert.throws(
    () => api.summarizeGpsQuality([], {
      accuracyBands: {
        excellent: 10,
        good: 5,
        acceptable: 20
      }
    }),
    /INVALID_ACCURACY_BANDS/
  );
});

test('spatial duplicate locations are detected', () => {
  const result = api.detectSpatialDuplicates([
    observation('A', 0.3, 32.5, 4),
    observation('B', 0.300001, 32.500001, 5)
  ]);

  assert.equal(result.duplicate_pairs, 1);
});

test('different repeat observations can be duplicates', () => {
  const a = observation('A', 0.3, 32.5, 4);
  const b = {
    ...a,
    identity: {
      ...a.identity,
      repeatContext: [{ group: 'visits', index: 2 }]
    }
  };

  assert.equal(
    api.detectSpatialDuplicates([a, b]).duplicate_pairs,
    1
  );
});

test('identical observation identity is not duplicated', () => {
  const a = observation('A', 0.3, 32.5, 4);
  const b = { ...a };

  assert.equal(
    api.detectSpatialDuplicates([a, b]).duplicate_pairs,
    0
  );
});

test('outlier screening requires sufficient sample size', () => {
  const result = api.detectSpatialOutliers([
    observation('A', 0.3, 32.5, 4),
    observation('B', 0.4, 32.6, 5),
    observation('C', 0.5, 32.7, 6)
  ]);

  assert.equal(result.status, 'INSUFFICIENT_SAMPLE_SIZE');
});

test('isolated spatial observation is flagged for review', () => {
  const result = api.detectSpatialOutliers([
    observation('A', 0.3, 32.5, 4),
    observation('B', 0.30001, 32.50001, 5),
    observation('C', 0.30002, 32.50002, 6),
    observation('D', 0.30003, 32.50003, 5),
    observation('E', 10, 40, 4)
  ]);

  assert.equal(result.outlier_count, 1);
  assert.equal(result.outliers[0].observation_index, 4);
});

test('haversine distance is zero for identical positions', () => {
  const point = { latitude: 0.3, longitude: 32.5 };

  assert.equal(api.haversineMeters(point, point), 0);
});

test('scientific report contains analytics and fingerprint', () => {
  const report = api.createScientificQualityReport([
    observation('A', 0.3, 32.5, 4),
    observation('B', 0.4, 32.6, 5)
  ], { studyId: 'SYNTHETIC-STUDY' });

  assert.equal(report.report_type, 'SCIENTIFIC_GPS_QUALITY');
  assert.equal(report.quality.total_observations, 2);
  assert.equal(report.sha256.length, 64);
});

test('report fingerprints are reproducible', () => {
  const data = [observation('A', 0.3, 32.5, 4)];

  const a = api.createScientificQualityReport(data, {
    generatedAt: '2026-12-27T00:00:00.000Z'
  });

  const b = api.createScientificQualityReport(data, {
    generatedAt: '2026-12-28T00:00:00.000Z'
  });

  assert.equal(a.sha256, b.sha256);
});

test('report rejects invalid input', () => {
  assert.throws(
    () => api.createScientificQualityReport(null),
    /OBSERVATIONS_ARRAY_REQUIRED/
  );
});

test('invalid accuracy is not counted as missing', () => {
  const result = api.summarizeGpsQuality([
    observation('A', 0.3, 32.5, 4),
    observation('B', 0.4, 32.6, null, {
      accuracy_status: 'ACCURACY_INVALID'
    }),
    observation('C', 0.5, 32.7, null)
  ]);

  assert.equal(result.accuracy.available, 1);
  assert.equal(result.accuracy.missing, 1);
  assert.equal(result.accuracy.invalid, 1);
  assert.equal(result.accuracy.bands.invalid, 1);
});

test('minimum outlier distance applies when MAD is nonzero', () => {
  const distances = [0, 90, 100, 110, 500];

  const observations = distances.map((meters, index) =>
    observation(
      `DIST-${index}`,
      meters / 111195,
      32.5,
      4
    )
  );

  const result = api.detectSpatialOutliers(observations, {
    minimumOutlierDistanceMeters: 1000,
    outlierMadMultiplier: 3
  });

  assert.ok(result.median_absolute_deviation > 0);
  assert.equal(result.threshold_meters, 1000);
  assert.equal(result.outlier_count, 0);
});
