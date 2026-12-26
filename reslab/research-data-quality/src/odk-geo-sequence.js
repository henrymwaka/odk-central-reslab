'use strict';

const { parseOdkGeopoint } = require('./odk-geopoint');

const TYPES = new Set(['geotrace', 'geoshape']);

function parseOdkGeoSequence(input, geometryType) {
  if (!TYPES.has(geometryType)) {
    return {
      valid: false,
      issues: ['UNSUPPORTED_ODK_GEO_SEQUENCE_TYPE']
    };
  }

  if (typeof input !== 'string' || input.trim() === '') {
    return {
      valid: false,
      geometry_type: geometryType,
      issues: ['GEO_SEQUENCE_REQUIRED']
    };
  }

  const segments = input.split(';');

  // ODK Briefcase geotrace and geoshape exports can
  // include one terminal semicolon. Preserve all actual
  // observations while rejecting interior empty segments.
  if (segments.at(-1)?.trim() === '')
    segments.pop();

  if (segments.length === 0 ||
      segments.some(segment => segment.trim() === '')) {
    return {
      valid: false,
      geometry_type: geometryType,
      issues: ['EMPTY_GEO_SEQUENCE_SEGMENT']
    };
  }

  const points = segments.map((segment, index) => ({
    index,
    parsed: parseOdkGeopoint(segment.trim())
  }));

  const issues = [];

  for (const point of points) {
    if (!point.parsed.valid) {
      issues.push({
        index: point.index,
        codes: point.parsed.issues
      });
    }
  }

  const minimum = geometryType === 'geoshape' ? 4 : 2;

  if (points.length < minimum)
    issues.push({ codes: ['INSUFFICIENT_GEO_SEQUENCE_POINTS'] });

  if (geometryType === 'geoshape' && points.length >= 4) {
    const first = points[0].parsed;
    const last = points[points.length - 1].parsed;

    if (first.valid && last.valid &&
        (first.latitude !== last.latitude ||
         first.longitude !== last.longitude ||
         first.altitude !== last.altitude))
      issues.push({ codes: ['GEOSHAPE_RING_NOT_CLOSED'] });
  }

  const valid = issues.length === 0;

  if (!valid) {
    return {
      valid: false,
      geometry_type: geometryType,
      point_count: points.length,
      issues,
      original: input
    };
  }

  const parsed = points.map(point => point.parsed);

  const coordinates = parsed.map(point =>
    point.geojson_coordinates
  );

  const accuracies = parsed.map(point =>
    point.accuracy_m
  );

  const accuracyStatuses = parsed.map(point =>
    point.accuracy_status
  );

  return {
    valid: true,
    geometry_type: geometryType,
    point_count: parsed.length,
    coordinates,
    accuracies,
    accuracy_statuses: accuracyStatuses,
    accuracy_available_count: accuracies.filter(
      value => value !== null
    ).length,
    accuracy_missing_count: accuracies.filter(
      value => value === null
    ).length,
    original: input
  };
}

module.exports = { parseOdkGeoSequence };
