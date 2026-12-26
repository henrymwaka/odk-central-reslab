'use strict';

const readline = require('node:readline');
const api = require('../src');

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity
});

let count = 0;
let passed = 0;
let failed = 0;
let missingAccuracy = 0;
const summaries = [];

function safeIdentity(value) {
  return String(value).replace(/[^a-zA-Z0-9_.:-]/g, '_');
}

rl.on('line', line => {
  if (!line.trim()) return;

  const parts = line.split('\t');

  if (parts.length !== 9)
    throw new Error('DATABASE_EXPORT_FORMAT_INVALID');

  const [
    definitionId,
    submissionId,
    formDefId,
    schemaId,
    instanceId,
    current,
    createdAt,
    xmlBase64,
    fieldsJson
  ] = parts;

  const xml = Buffer.from(xmlBase64, 'hex').toString('utf8');
  const formFields = JSON.parse(fieldsJson);

  if (!xml || !formFields.length)
    throw new Error('SUBMISSION_XML_OR_SCHEMA_MISSING');

  const result = api.extractOdkGpsEvidence({
    xml,
    submissionId,
    submissionDefId: definitionId,
    formDefId,
    schemaId,
    instanceId,
    current: current === 'true',
    createdAt,
    formFields
  });

  const gps = result.observations;

  const gpsMissing = gps.filter(
    item => item.parsed.accuracy_status === 'ACCURACY_NOT_PROVIDED'
  ).length;

  const outcome = result.valid ? 'PASS' : 'FAIL';

  count += 1;
  if (result.valid) passed += 1;
  else failed += 1;

  missingAccuracy += gpsMissing;

  summaries.push({
    definition: safeIdentity(definitionId),
    submission: safeIdentity(submissionId),
    form_definition: safeIdentity(formDefId),
    schema: safeIdentity(schemaId),
    current,
    xml_sha256: result.xml_sha256,
    xml_instance_id_match: result.xml_instance_id_match,
    geopoint_count_expected: result.total_geopoints === 1,
    geopoints: result.total_geopoints,
    passed: result.passed,
    failed: result.failed,
    missing_accuracy: gpsMissing,
    result: outcome
  });

  // XML and coordinate values are intentionally excluded.
  // Only source identifiers, hashes and aggregate results are reported.
});

rl.on('close', () => {
  console.log(JSON.stringify({
    operation: 'READ_ONLY_ODK_GPS_EVIDENCE_VERIFICATION',
    records: count,
    passed,
    failed,
    missing_accuracy_observations: missingAccuracy,
    results: summaries
  }, null, 2));

  if (
    count !== 3 ||
    failed !== 0 ||
    passed !== 3 ||
    summaries.some(item =>
      item.xml_instance_id_match !== true ||
      item.geopoint_count_expected !== true ||
      item.geopoints !== 1
    )
  )
    process.exitCode = 1;
});
