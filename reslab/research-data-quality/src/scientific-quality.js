'use strict';

const DEFAULT_POLICY = Object.freeze({
  accuracyBands: {
    excellent: 5,
    good: 10,
    acceptable: 20
  },
  duplicateDistanceMeters: 5,
  minimumOutlierDistanceMeters: 1000,
  outlierMadMultiplier: 3
});

function median(values) {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function percentile(values, fraction) {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);

  return lower === upper
    ? sorted[lower]
    : sorted[lower] +
      (sorted[upper] - sorted[lower]) * (position - lower);
}

function validatePolicy(policy = {}) {
  const merged = {
    ...DEFAULT_POLICY,
    ...policy,
    accuracyBands: {
      ...DEFAULT_POLICY.accuracyBands,
      ...(policy.accuracyBands || {})
    }
  };

  const bands = merged.accuracyBands;

  if (![bands.excellent, bands.good, bands.acceptable]
    .every(Number.isFinite) ||
    bands.excellent < 0 ||
    bands.good < bands.excellent ||
    bands.acceptable < bands.good)
    throw new RangeError('INVALID_ACCURACY_BANDS');

  for (const key of [
    'duplicateDistanceMeters',
    'minimumOutlierDistanceMeters',
    'outlierMadMultiplier'
  ]) {
    if (!Number.isFinite(merged[key]) || merged[key] < 0)
      throw new RangeError(`INVALID_POLICY:${key}`);
  }

  return merged;
}

function validateObservation(observation, index) {
  const issues = [];

  if (!observation || typeof observation !== 'object')
    return { index, valid: false, issues: ['OBSERVATION_REQUIRED'] };

  const identity = observation.identity;

  if (!identity ||
      typeof identity.submissionId !== 'string' ||
      !identity.submissionId ||
      typeof identity.fieldPath !== 'string' ||
      !identity.fieldPath ||
      typeof identity.revisionId !== 'string' ||
      !identity.revisionId)
    issues.push('OBSERVATION_IDENTITY_INVALID');

  const { latitude, longitude, altitude } = observation;

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)
    issues.push('LATITUDE_INVALID');

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    issues.push('LONGITUDE_INVALID');

  if (altitude != null && !Number.isFinite(altitude))
    issues.push('ALTITUDE_INVALID');

  const accuracyStatus =
    observation.accuracy_status || 'ACCURACY_NOT_PROVIDED';

  const accuracyAvailable =
    accuracyStatus === 'ACCURACY_AVAILABLE';

  const accuracyInvalid =
    accuracyStatus === 'ACCURACY_INVALID';

  if (![
    'ACCURACY_AVAILABLE',
    'ACCURACY_NOT_PROVIDED',
    'ACCURACY_INVALID'
  ].includes(accuracyStatus))
    issues.push('ACCURACY_STATUS_INVALID');

  if (accuracyAvailable &&
      (!Number.isFinite(observation.accuracy_m) ||
       observation.accuracy_m < 0))
    issues.push('ACCURACY_VALUE_INVALID');

  if (!accuracyAvailable && observation.accuracy_m != null)
    issues.push('ACCURACY_STATUS_VALUE_CONFLICT');

  return {
    index,
    valid: issues.length === 0,
    issues,
    identity,
    latitude,
    longitude,
    altitude: altitude ?? null,
    accuracy_m: accuracyAvailable ? observation.accuracy_m : null,
    accuracy_status: accuracyStatus
  };
}

function haversineMeters(a, b) {
  const radians = value => value * Math.PI / 180;
  const earthRadius = 6371008.8;

  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);

  const lat1 = radians(a.latitude);
  const lat2 = radians(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(dLon / 2) ** 2;

  return 2 * earthRadius *
    Math.asin(Math.sqrt(Math.min(1, h)));
}

function classifyAccuracy(value, bands) {
  if (value == null) return 'missing';
  if (value <= bands.excellent) return 'excellent';
  if (value <= bands.good) return 'good';
  if (value <= bands.acceptable) return 'acceptable';
  return 'poor';
}

function summarizeGpsQuality(observations, policy = {}) {
  if (!Array.isArray(observations))
    throw new TypeError('OBSERVATIONS_ARRAY_REQUIRED');

  const rules = validatePolicy(policy);
  const assessed = observations.map(validateObservation);
  const valid = assessed.filter(item => item.valid);
  const invalid = assessed.filter(item => !item.valid);

  const accuracyValues = valid
    .filter(item => item.accuracy_status === 'ACCURACY_AVAILABLE')
    .map(item => item.accuracy_m);

  const missingAccuracy = valid.filter(
    item => item.accuracy_status === 'ACCURACY_NOT_PROVIDED'
  ).length;

  const invalidAccuracy = valid.filter(
    item => item.accuracy_status === 'ACCURACY_INVALID'
  ).length;

  const bands = {
    excellent: 0,
    good: 0,
    acceptable: 0,
    poor: 0,
    missing: missingAccuracy,
    invalid: invalidAccuracy
  };

  for (const value of accuracyValues)
    bands[classifyAccuracy(value, rules.accuracyBands)]++;

  const count = observations.length;

  return {
    total_observations: count,
    valid_observations: valid.length,
    invalid_observations: invalid.length,
    gps_coverage_percent: count
      ? valid.length / count * 100
      : null,
    accuracy: {
      available: accuracyValues.length,
      missing: missingAccuracy,
      invalid: invalidAccuracy,
      minimum: accuracyValues.length ? Math.min(...accuracyValues) : null,
      maximum: accuracyValues.length ? Math.max(...accuracyValues) : null,
      mean: accuracyValues.length
        ? accuracyValues.reduce((a, b) => a + b, 0) /
          accuracyValues.length
        : null,
      median: median(accuracyValues),
      percentile_90: percentile(accuracyValues, 0.90),
      bands
    },
    altitude: {
      available: valid.filter(item => item.altitude != null).length,
      missing: valid.filter(item => item.altitude == null).length
    },
    validation_findings: invalid.map(item => ({
      index: item.index,
      issues: item.issues
    }))
  };
}

function detectSpatialDuplicates(observations, policy = {}) {
  if (!Array.isArray(observations))
    throw new TypeError('OBSERVATIONS_ARRAY_REQUIRED');

  const rules = validatePolicy(policy);
  const valid = observations
    .map(validateObservation)
    .filter(item => item.valid);

  const duplicates = [];

  for (let i = 0; i < valid.length; i++) {
    for (let j = i + 1; j < valid.length; j++) {
      const a = valid[i];
      const b = valid[j];

      if (a.identity.submissionId === b.identity.submissionId &&
          a.identity.fieldPath === b.identity.fieldPath &&
          a.identity.revisionId === b.identity.revisionId &&
          JSON.stringify(a.identity.repeatContext || []) ===
          JSON.stringify(b.identity.repeatContext || []))
        continue;

      const distance = haversineMeters(a, b);

      if (distance <= rules.duplicateDistanceMeters) {
        duplicates.push({
          observation_a: a.index,
          observation_b: b.index,
          distance_meters: distance,
          classification: 'POTENTIAL_SPATIAL_DUPLICATE'
        });
      }
    }
  }

  return {
    observations_checked: valid.length,
    duplicate_pairs: duplicates.length,
    results: duplicates
  };
}

function detectSpatialOutliers(observations, policy = {}) {
  if (!Array.isArray(observations))
    throw new TypeError('OBSERVATIONS_ARRAY_REQUIRED');

  const rules = validatePolicy(policy);
  const valid = observations
    .map(validateObservation)
    .filter(item => item.valid);

  if (valid.length < 4) {
    return {
      observations_checked: valid.length,
      outliers: [],
      status: 'INSUFFICIENT_SAMPLE_SIZE'
    };
  }

  const center = {
    latitude: median(valid.map(item => item.latitude)),
    longitude: median(valid.map(item => item.longitude))
  };

  const distances = valid.map(item => ({
    index: item.index,
    distance: haversineMeters(item, center)
  }));

  const distanceMedian = median(distances.map(item => item.distance));
  const mad = median(distances.map(item =>
    Math.abs(item.distance - distanceMedian)
  ));

  const statisticalThreshold = mad === 0
    ? distanceMedian * rules.outlierMadMultiplier
    : distanceMedian + rules.outlierMadMultiplier * 1.4826 * mad;

  const threshold = Math.max(
    rules.minimumOutlierDistanceMeters,
    statisticalThreshold
  );

  const outliers = distances
    .filter(item => item.distance > threshold)
    .map(item => ({
      observation_index: item.index,
      distance_from_median_center_meters: item.distance,
      threshold_meters: threshold,
      classification: 'POTENTIAL_SPATIAL_OUTLIER'
    }));

  return {
    observations_checked: valid.length,
    median_center: center,
    median_distance_meters: distanceMedian,
    median_absolute_deviation: mad,
    threshold_meters: threshold,
    outlier_count: outliers.length,
    outliers,
    status: 'ASSESSED'
  };
}

module.exports = {
  DEFAULT_POLICY,
  summarizeGpsQuality,
  detectSpatialDuplicates,
  detectSpatialOutliers,
  haversineMeters
};
