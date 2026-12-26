'use strict';

function mapRecord(record, dictionary) {
  const output = {
    record_id: record.record_id,
    dictionary_id: dictionary.dictionary_id,
    dictionary_version: dictionary.version
  };

  for (const variable of dictionary.variables) {
    output[variable.variable_id] =
      record.values?.[variable.variable_id] ?? null;
  }

  output.gps_latitude = record.gps?.latitude ?? null;
  output.gps_longitude = record.gps?.longitude ?? null;
  output.gps_accuracy_m = record.gps?.accuracy_m ?? null;

  return output;
}

function toCsv(records, dictionary) {
  const rows = records.map(record => mapRecord(record, dictionary));
  if (rows.length === 0) return '';

  const columns = Object.keys(rows[0]);
  const quote = value => {
    if (value === null || value === undefined) return '';
    const text = String(value);
    return /[",\r\n]/.test(text)
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  };

  return [
    columns.join(','),
    ...rows.map(row => columns.map(c => quote(row[c])).join(','))
  ].join('\r\n') + '\r\n';
}

module.exports = { mapRecord, toCsv };
