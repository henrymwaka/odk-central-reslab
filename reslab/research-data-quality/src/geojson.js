'use strict';

const { validateGeometry } = require('./geojson-validation');

function accuracyEvidence(value) {
  if (value === undefined || value === null)
    return { status: 'ACCURACY_NOT_PROVIDED', accuracy_m: null };

  if (typeof value !== 'number' ||
      !Number.isFinite(value) || value < 0)
    return { status: 'ACCURACY_INVALID', accuracy_m: null };

  return { status: 'ACCURACY_AVAILABLE', accuracy_m: value };
}


function inspectFeature(feature, index) {
  const issues = [];

  if (!feature || feature.type !== 'Feature')
    return {
      valid: false,
      feature_index: index,
      issues: ['INVALID_FEATURE']
    };

  if (feature.id === undefined || feature.id === null)
    issues.push('SUBMISSION_ID_NOT_PROVIDED');

  if (feature.geometry === null)
    issues.push('GEOMETRY_NOT_PROVIDED');

  const geometryIssues = validateGeometry(feature.geometry);
  issues.push(...geometryIssues);

  const properties = feature.properties;

  if (properties !== null &&
      (typeof properties !== 'object' || Array.isArray(properties)))
    issues.push('INVALID_FEATURE_PROPERTIES');

  const fieldpath = properties?.fieldpath ?? null;

  if (typeof fieldpath !== 'string')
    issues.push('FIELD_PATH_NOT_PROVIDED');

  const accuracy = accuracyEvidence(properties?.accuracy_m);

  if (accuracy.status === 'ACCURACY_INVALID')
    issues.push('GPS_ACCURACY_INVALID');

  const blockingIssues = [
    'INVALID_FEATURE',
    'GEOMETRY_NOT_PROVIDED',
    'INVALID_FEATURE_PROPERTIES',
    'GPS_ACCURACY_INVALID'
  ];

  const valid = geometryIssues.length === 0 &&
    !issues.some(issue => blockingIssues.includes(issue));

  return {
    valid,
    feature_index: index,
    submission_id: feature.id ?? null,
    fieldpath: typeof fieldpath === 'string' ? fieldpath : null,
    geometry_type: feature.geometry?.type ?? null,
    accuracy,
    issues,
    source_feature: structuredClone(feature)
  };
}

function inspectFeatureCollection(collection) {
  if (!collection || collection.type !== 'FeatureCollection')
    return {
      valid: false,
      total: 0,
      features: [],
      issues: ['INVALID_FEATURE_COLLECTION']
    };

  if (!Array.isArray(collection.features))
    return {
      valid: false,
      total: 0,
      features: [],
      issues: ['FEATURES_ARRAY_REQUIRED']
    };

  const features = collection.features.map(inspectFeature);
  const counts = new Map();

  for (const feature of features) {
    if (feature.submission_id === null) continue;
    const id = String(feature.submission_id);
    counts.set(id, (counts.get(id) || 0) + 1);
  }

  for (const feature of features) {
    if (feature.submission_id !== null &&
        counts.get(String(feature.submission_id)) > 1) {
      feature.issues.push('DUPLICATE_SUBMISSION_ID');
      feature.valid = false;
    }
  }

  return {
    valid: features.every(f => f.valid),
    total: features.length,
    passed: features.filter(f => f.valid).length,
    failed: features.filter(f => !f.valid).length,
    missing_accuracy: features.filter(
      f => f.accuracy.status === 'ACCURACY_NOT_PROVIDED').length,
    invalid_accuracy: features.filter(
      f => f.accuracy.status === 'ACCURACY_INVALID').length,
    issues: [],
    features
  };
}

function createGisExport(report) {
  return {
    type: 'FeatureCollection',
    features: report.features
      .filter(f => f.geometry_type !== null)
      .map(f => ({
        type: 'Feature',
        id: f.submission_id,
        geometry: structuredClone(f.source_feature.geometry),
        properties: {
          source_fieldpath: f.fieldpath,
          accuracy_status: f.accuracy.status,
          accuracy_m: f.accuracy.accuracy_m,
          quality_valid: f.valid,
          quality_issues: [...f.issues]
        }
      }))
  };
}

module.exports = {
  accuracyEvidence,
  inspectFeature,
  inspectFeatureCollection,
  createGisExport
};
