'use strict';

const { Parser } = require('htmlparser2');
const { createHash } = require('node:crypto');
const { parseOdkGeopoint } = require('./odk-geopoint');

function localName(name) {
  return name.split(':').pop();
}

function sha256(value) {
  return createHash('sha256')
    .update(value, 'utf8')
    .digest('hex');
}

function extractOdkGpsEvidence(input) {
  const {
    xml,
    submissionId,
    submissionDefId,
    formDefId,
    schemaId,
    instanceId,
    createdAt,
    current,
    formFields
  } = input;

  if (typeof xml !== 'string' || !xml.trim())
    throw new Error('SUBMISSION_XML_REQUIRED');

  for (const [key, value] of Object.entries({
    submissionId,
    submissionDefId,
    formDefId,
    schemaId,
    instanceId
  })) {
    if (value === undefined || value === null ||
        String(value).trim() === '')
      throw new Error(`REVISION_IDENTITY_REQUIRED:${key}`);
  }

  if (!Array.isArray(formFields))
    throw new TypeError('FORM_FIELDS_REQUIRED');

  const fields = new Map();

  for (const field of formFields) {
    if (typeof field.path !== 'string' ||
        typeof field.type !== 'string')
      throw new Error('INVALID_FORM_FIELD_METADATA');

    fields.set(field.path, field);
  }

  const geopointPaths = new Set(
    formFields
      .filter(field => field.type === 'geopoint')
      .map(field => field.path)
  );

  const repeatPaths = new Set(
    formFields
      .filter(field => field.type === 'repeat')
      .map(field => field.path)
  );

  const stack = [];
  const observations = [];
  const errors = [];
  let xmlInstanceId = null;
  let rootSeen = false;

  const parser = new Parser({
    onopentag(name) {
      const tag = localName(name);

      if (!rootSeen) {
        rootSeen = true;
        stack.push({
          path: '',
          text: '',
          counters: new Map(),
          repeatContext: []
        });
        return;
      }

      const parent = stack[stack.length - 1];

      if (!parent)
        throw new Error('XML_STACK_INVALID');

      const path = `${parent.path}/${tag}`;
      const field = fields.get(path);

      const repeatContext = [...parent.repeatContext];

      if (repeatPaths.has(path)) {
        const index = parent.counters.get(path) || 0;
        parent.counters.set(path, index + 1);

        repeatContext.push({ path, index });
      }

      stack.push({
        path,
        text: '',
        field,
        counters: new Map(),
        repeatContext
      });
    },

    ontext(text) {
      const node = stack[stack.length - 1];
      if (node) node.text += text;
    },

    onclosetag() {
      const node = stack.pop();

      if (!node) {
        errors.push('XML_STACK_UNBALANCED');
        return;
      }

      if (node.path === '/meta/instanceID') {
        xmlInstanceId = node.text.trim();
        return;
      }

      if (!geopointPaths.has(node.path))
        return;

      const parsed = parseOdkGeopoint(node.text);

      observations.push({
        field_path: node.path,
        field_type: 'geopoint',
        repeat_context: node.repeatContext,
        original_value: node.text,
        valid: parsed.valid,
        parsed,
        identity: {
          submissionId: String(submissionId),
          fieldPath: node.path,
          revisionId: String(submissionDefId),
          repeatContext: node.repeatContext
        }
      });
    },

    onerror() {
      errors.push('XML_PARSE_ERROR');
    }
  }, {
    xmlMode: true,
    decodeEntities: true,
    recognizeSelfClosing: true
  });

  parser.write(xml);
  parser.end();

  if (!rootSeen || stack.length !== 0)
    errors.push('XML_STRUCTURE_INCOMPLETE');

  const xmlFingerprint = sha256(xml);

  const instanceIdMatch =
    xmlInstanceId !== null &&
    xmlInstanceId === String(instanceId);

  if (xmlInstanceId === null)
    errors.push('XML_INSTANCE_ID_MISSING');
  else if (!instanceIdMatch)
    errors.push('XML_INSTANCE_ID_MISMATCH');

  const evidence = observations.map(observation => ({
    ...observation,
    source: {
      type: 'odk-submission-xml',
      submission_id: String(submissionId),
      submission_definition_id: String(submissionDefId),
      form_definition_id: String(formDefId),
      schema_id: String(schemaId),
      instance_id: String(instanceId),
      current: current ?? null,
      created_at: createdAt ?? null,
      xml_sha256: xmlFingerprint
    }
  }));

  return {
    valid: errors.length === 0 &&
      evidence.every(item => item.valid),
    submission_id: String(submissionId),
    submission_definition_id: String(submissionDefId),
    form_definition_id: String(formDefId),
    schema_id: String(schemaId),
    instance_id: String(instanceId),
    xml_instance_id_match: instanceIdMatch,
    current: current ?? null,
    xml_sha256: xmlFingerprint,
    extraction_version: 'B2-R2-A1',
    total_geopoints: evidence.length,
    passed: evidence.filter(item => item.valid).length,
    failed: evidence.filter(item => !item.valid).length,
    errors,
    observations: evidence
  };
}

module.exports = {
  extractOdkGpsEvidence,
  sha256,
  localName
};
