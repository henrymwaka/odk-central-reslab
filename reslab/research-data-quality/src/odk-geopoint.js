'use strict';

const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function parseNumber(token) {
  if (typeof token !== 'string' || !NUMBER.test(token))
    return { valid: false, value: null };

  const value = Number(token);

  if (!Number.isFinite(value))
    return { valid: false, value: null };

  return { valid: true, value };
}

function parseOdkGeopoint(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return {
      valid: false,
      status: 'GEOPOINT_EMPTY',
      issues: ['GEOPOINT_VALUE_REQUIRED'],
      original: input ?? null
    };
  }

  const tokens = input.trim().split(/\s+/);

  if (tokens.length < 2 || tokens.length > 4) {
    return {
      valid: false,
      status: 'GEOPOINT_INVALID',
      issues: ['GEOPOINT_COMPONENT_COUNT_INVALID'],
      original: input
    };
  }

  const parsed = tokens.map(parseNumber);

  if (parsed.some(x => !x.valid)) {
    return {
      valid: false,
      status: 'GEOPOINT_INVALID',
      issues: ['GEOPOINT_COMPONENT_NOT_NUMERIC'],
      original: input
    };
  }

  const [latitude, longitude, altitude, accuracy] =
    parsed.map(x => x.value);

  const issues = [];

  if (latitude < -90 || latitude > 90)
    issues.push('LATITUDE_OUT_OF_RANGE');

  if (longitude < -180 || longitude > 180)
    issues.push('LONGITUDE_OUT_OF_RANGE');

  if (accuracy !== undefined && accuracy < 0)
    issues.push('ACCURACY_NEGATIVE');

  if (issues.length > 0) {
    return {
      valid: false,
      status: 'GEOPOINT_INVALID',
      issues,
      original: input
    };
  }

  const accuracyStatus = accuracy === undefined
    ? 'ACCURACY_NOT_PROVIDED'
    : 'ACCURACY_AVAILABLE';

  return {
    valid: true,
    status: 'GEOPOINT_PARSED',
    original: input,
    components: tokens.length,
    latitude,
    longitude,
    altitude: altitude ?? null,
    accuracy_m: accuracy ?? null,
    accuracy_status: accuracyStatus,
    geojson_coordinates: altitude === undefined
      ? [longitude, latitude]
      : [longitude, latitude, altitude]
  };
}

module.exports = { parseOdkGeopoint };
