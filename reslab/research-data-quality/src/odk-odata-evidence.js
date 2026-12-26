'use strict';

const { parseOdkGeopoint } = require('./odk-geopoint');

function normalizePoint(geometry, identity) {
  if (!geometry || geometry.type !== 'Point' ||
      !Array.isArray(geometry.coordinates))
    return {
      valid: false,
      status: 'GEOMETRY_INVALID',
      identity,
      issues: ['ODATA_POINT_INVALID']
    };

  const [longitude, latitude, altitude] = geometry.coordinates;
  const accuracy = geometry.properties?.accuracy;

  const parsed = parseOdkGeopoint([
    latitude,
    longitude,
    ...(altitude === undefined ? [] : [altitude]),
    ...(accuracy === undefined ? [] : [accuracy])
  ].join(' '));

  return {
    valid: parsed.valid,
    status: parsed.valid ? 'ODATA_EVIDENCE_VALID' : 'ODATA_EVIDENCE_INVALID',
    source: 'odk-odata',
    identity,
    latitude: parsed.latitude ?? null,
    longitude: parsed.longitude ?? null,
    altitude: parsed.altitude ?? null,
    accuracy_m: parsed.accuracy_m ?? null,
    accuracy_status: parsed.accuracy_status ?? 'ACCURACY_INVALID',
    issues: parsed.issues || [],
    original_geometry: geometry
  };
}

function normalizeSequence(geometry, identity) {
  if (!geometry || !['LineString', 'Polygon'].includes(geometry.type))
    return {
      valid: false,
      status: 'GEOMETRY_INVALID',
      identity,
      issues: ['ODATA_SEQUENCE_INVALID']
    };

  const coordinates = geometry.type === 'Polygon'
    ? geometry.coordinates?.[0]
    : geometry.coordinates;

  if (!Array.isArray(coordinates))
    return {
      valid: false,
      status: 'GEOMETRY_INVALID',
      identity,
      issues: ['ODATA_COORDINATES_REQUIRED']
    };

  const accuracies = geometry.properties?.accuracies;
  const issues = [];

  if (accuracies !== undefined &&
      (!Array.isArray(accuracies) ||
       accuracies.length !== coordinates.length))
    issues.push('ODATA_ACCURACY_ALIGNMENT_MISMATCH');

  const observations = coordinates.map((position, index) => {
    if (!Array.isArray(position) ||
        position.length < 2 || position.length > 3) {
      return {
        valid: false,
        index,
        issues: ['ODATA_POSITION_INVALID']
      };
    }

    const accuracy = Array.isArray(accuracies)
      ? accuracies[index]
      : undefined;

    const [longitude, latitude, altitude] = position;

    const parsed = parseOdkGeopoint([
      latitude,
      longitude,
      ...(altitude === undefined ? [] : [altitude]),
      ...(accuracy === undefined || accuracy === null
        ? []
        : [accuracy])
    ].join(' '));

    return {
      valid: parsed.valid,
      index,
      latitude,
      longitude,
      altitude: altitude ?? null,
      accuracy_m: accuracy ?? null,
      accuracy_status: accuracy == null
        ? 'ACCURACY_NOT_PROVIDED'
        : parsed.valid
          ? 'ACCURACY_AVAILABLE'
          : 'ACCURACY_INVALID',
      issues: parsed.issues || []
    };
  });

  return {
    valid: issues.length === 0 &&
      observations.every(x => x.valid),
    source: 'odk-odata',
    identity,
    geometry_type: geometry.type,
    observations,
    issues
  };
}

module.exports = {
  normalizeOdataPoint: normalizePoint,
  normalizeOdataSequence: normalizeSequence
};
