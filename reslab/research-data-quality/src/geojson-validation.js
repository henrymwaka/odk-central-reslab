'use strict';

const GEOMETRIES = new Set([
  'Point', 'MultiPoint', 'LineString',
  'MultiLineString', 'Polygon', 'MultiPolygon',
  'GeometryCollection'
]);

function positionIssues(position, path) {
  if (!Array.isArray(position) ||
      position.length < 2 || position.length > 3)
    return [`${path}:INVALID_POSITION_DIMENSION`];

  const issues = [];

  if (!position.every(Number.isFinite))
    issues.push(`${path}:NON_FINITE_COORDINATE`);

  if (Number.isFinite(position[0]) &&
      (position[0] < -180 || position[0] > 180))
    issues.push(`${path}:LONGITUDE_OUT_OF_RANGE`);

  if (Number.isFinite(position[1]) &&
      (position[1] < -90 || position[1] > 90))
    issues.push(`${path}:LATITUDE_OUT_OF_RANGE`);

  return issues;
}

function validateLine(coords, path, minimum = 2) {
  if (!Array.isArray(coords) || coords.length < minimum)
    return [`${path}:INSUFFICIENT_POSITIONS`];

  return coords.flatMap((p, i) =>
    positionIssues(p, `${path}[${i}]`)
  );
}

function validateRing(ring, path) {
  const issues = validateLine(ring, path, 4);

  if (Array.isArray(ring) && ring.length >= 4) {
    const first = ring[0];
    const last = ring[ring.length - 1];

    if (!Array.isArray(first) || !Array.isArray(last) ||
        first.length !== last.length ||
        first.some((v, i) => v !== last[i]))
      issues.push(`${path}:RING_NOT_CLOSED`);
  }

  return issues;
}

function validateGeometry(geometry, path = 'geometry') {
  if (geometry === null) return [];

  if (!geometry || typeof geometry !== 'object' ||
      !GEOMETRIES.has(geometry.type))
    return [`${path}:UNSUPPORTED_GEOMETRY`];

  const c = geometry.coordinates;

  switch (geometry.type) {
    case 'Point':
      return positionIssues(c, path);

    case 'MultiPoint':
      return Array.isArray(c) && c.length > 0
        ? c.flatMap((p, i) => positionIssues(p, `${path}[${i}]`))
        : [`${path}:EMPTY_MULTIPOINT`];

    case 'LineString':
      return validateLine(c, path);

    case 'MultiLineString':
      return Array.isArray(c) && c.length > 0
        ? c.flatMap((line, i) => validateLine(line, `${path}[${i}]`))
        : [`${path}:EMPTY_MULTILINESTRING`];

    case 'Polygon':
      return Array.isArray(c) && c.length > 0
        ? c.flatMap((ring, i) => validateRing(ring, `${path}[${i}]`))
        : [`${path}:EMPTY_POLYGON`];

    case 'MultiPolygon':
      return Array.isArray(c) && c.length > 0
        ? c.flatMap((polygon, i) =>
            Array.isArray(polygon) && polygon.length > 0
              ? polygon.flatMap((ring, j) =>
                  validateRing(ring, `${path}[${i}][${j}]`))
              : [`${path}[${i}]:EMPTY_POLYGON`])
        : [`${path}:EMPTY_MULTIPOLYGON`];

    case 'GeometryCollection':
      return Array.isArray(geometry.geometries)
        ? geometry.geometries.flatMap((g, i) =>
            validateGeometry(g, `${path}.geometries[${i}]`))
        : [`${path}:INVALID_GEOMETRIES_ARRAY`];

    default:
      return [`${path}:UNSUPPORTED_GEOMETRY`];
  }
}

module.exports = { GEOMETRIES, positionIssues, validateGeometry };
