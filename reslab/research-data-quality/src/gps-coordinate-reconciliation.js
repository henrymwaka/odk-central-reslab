'use strict';

function compareCoordinates(a, b, options = {}) {
  const tolerance = options.coordinateTolerance ?? 0;

  if (!Number.isFinite(tolerance) || tolerance < 0)
    throw new RangeError('INVALID_COORDINATE_TOLERANCE');

  if (!a || !b ||
      !Number.isFinite(a.latitude) ||
      !Number.isFinite(a.longitude) ||
      !Number.isFinite(b.latitude) ||
      !Number.isFinite(b.longitude)) {
    return {
      status: 'COORDINATE_UNAVAILABLE',
      issues: ['COORDINATE_EVIDENCE_MISSING']
    };
  }

  const latitudeDifference = Math.abs(a.latitude - b.latitude);
  const longitudeDifference = Math.abs(a.longitude - b.longitude);

  const altitudeComparable =
    a.altitude != null && b.altitude != null;

  const altitudeDifference = altitudeComparable
    ? Math.abs(a.altitude - b.altitude)
    : null;

  const matches =
    latitudeDifference <= tolerance &&
    longitudeDifference <= tolerance &&
    (!altitudeComparable || altitudeDifference <= tolerance);

  return {
    status: matches ? 'COORDINATES_MATCH' : 'COORDINATE_MISMATCH',
    latitude_difference: latitudeDifference,
    longitude_difference: longitudeDifference,
    altitude_difference: altitudeDifference,
    altitude_comparable: altitudeComparable,
    issues: matches ? [] : ['SOURCE_COORDINATES_DISAGREE']
  };
}

module.exports = { compareCoordinates };
