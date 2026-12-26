'use strict';

const { parseOdkGeopoint } = require('./odk-geopoint');
const { parseOdkGeoSequence } = require('./odk-geo-sequence');

function normalizePoint(row, field, identity) {
  const prefix = `${field}-`;

  const latitude = row[`${prefix}Latitude`];
  const longitude = row[`${prefix}Longitude`];
  const altitude = row[`${prefix}Altitude`];
  const accuracy = row[`${prefix}Accuracy`];

  if (latitude == null || longitude == null ||
      latitude === '' || longitude === '') {
    return {
      valid: false,
      source: 'odk-briefcase',
      identity,
      status: 'GEOMETRY_MISSING',
      issues: ['BRIEFCASE_COORDINATES_MISSING']
    };
  }

  const values = [
    latitude,
    longitude,
    ...(altitude == null || altitude === '' ? [] : [altitude]),
    ...(accuracy == null || accuracy === '' ? [] : [accuracy])
  ];

  const parsed = parseOdkGeopoint(values.join(' '));

  return {
    ...parsed,
    source: 'odk-briefcase',
    identity,
    accuracy_status: accuracy == null || accuracy === ''
      ? 'ACCURACY_NOT_PROVIDED'
      : parsed.valid
        ? 'ACCURACY_AVAILABLE'
        : 'ACCURACY_INVALID'
  };
}

function normalizeSequence(value, geometryType, identity) {
  const result = parseOdkGeoSequence(value, geometryType);

  return {
    ...result,
    source: 'odk-briefcase',
    identity
  };
}

module.exports = {
  normalizeBriefcasePoint: normalizePoint,
  normalizeBriefcaseSequence: normalizeSequence
};
