'use strict';

function mapRecord(record, dictionary) {
  const output = {
    record_id: record.record_id,
    dictionary_id: dictionary.dictionary_id,
    dictionary_version: dictionary.version
  };

  for (const variable of dictionary.variables)
    output[variable.variable_id] =
      record.values?.[variable.variable_id] ?? null;

  output.gps_latitude = record.gps?.latitude ?? null;
  output.gps_longitude = record.gps?.longitude ?? null;
  output.gps_accuracy_m = record.gps?.accuracy_m ?? null;

  return output;
}

function csvCell(value, isText = false) {
  if (value === null || value === undefined) return '';

  let text = String(value);

  if (isText && /^[\s]*[=+\-@]/.test(text))
    text = `'${text}`;

  if (/^[\t\r]/.test(text))
    text = `'${text}`;

  return /[",\r\n]/.test(text)
    ? `"${text.replace(/"/g, '""')}"`
    : text;
}

function toCsv(records, dictionary) {
  if (records.length === 0) return '';

  const rows = records.map(record => mapRecord(record, dictionary));
  const columns = Object.keys(rows[0]);

  const types = Object.fromEntries(
    dictionary.variables.map(v => [v.variable_id, v.data_type])
  );

  const textColumns = new Set([
    'record_id', 'dictionary_id', 'dictionary_version',
    ...Object.keys(types).filter(k =>
      ['string', 'choice', 'date'].includes(types[k])
    )
  ]);

  return [
    columns.join(','),
    ...rows.map(row => columns.map(column =>
      csvCell(row[column], textColumns.has(column))
    ).join(','))
  ].join('\r\n') + '\r\n';
}

module.exports = { mapRecord, toCsv, csvCell };
