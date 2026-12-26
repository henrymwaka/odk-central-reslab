# ResLab Research Data Quality

A standalone research data dictionary and validation package.

## Requirements

Node.js >=20.

## Run tests

npm test

## Validate example dictionary

npm run validate-example

## API

The package exposes dictionary validation, stable identifier
checks, unit validation, measurement validation, GPS assessment,
record and batch validation, provenance creation and CSV mapping.

## GPS policy

GPS thresholds are supplied by the study. The package does not
assume one universal accuracy threshold.

The default mode is warning. A study may explicitly select
rejection where its protocol requires it.

## Data integrity

Validation does not modify submitted observations. Quality
reports describe findings separately from source records.

## Compatibility

The initial package is independent of ODK Central's database
and backend submodule. Integration is a separately qualified stage.

## R2 hardening

R2 uses Ajv Draft 2020-12 to execute the published dictionary schema.

Additional safeguards include:
- Strict scientific value type checking.
- Calendar-date validation.
- Configurable GPS policy validation.
- Immutable dictionary snapshots.
- Canonical SHA256 dictionary fingerprints.
- Provenance fingerprint requirements.
- CSV formula-injection protection for text fields.
- Separate warning and error counts.

Validation never modifies original submitted values.

## ODK GeoJSON integration

`inspectFeatureCollection()` accepts ODK-style FeatureCollections.

Supported geometry types:
Point, MultiPoint, LineString, MultiLineString, Polygon,
MultiPolygon and GeometryCollection.

The adapter validates geometry structures, coordinate ranges,
submission identity and field-path metadata.

GPS accuracy is tracked separately from geometry coordinates.
Missing accuracy is reported rather than inferred.

`createGisExport()` creates a quality-annotated FeatureCollection
while retaining original source geometry.

## Original ODK GPS evidence

B2-R1 introduces strict parsing of original ODK geopoint values:

`latitude longitude altitude accuracy`

The parser preserves zero accuracy and distinguishes missing,
invalid and available accuracy.

Repeatable geotrace and geoshape sequences preserve one accuracy
entry per coordinate position, including null entries.

The reconciliation engine accepts independently sourced evidence
such as original submission XML, OData and Briefcase exports.
It reports disagreement rather than silently selecting one value.

XML extraction and live ODK integration remain separate work packages.

## Cross-source GPS evidence reconciliation

B2-R3 introduces ODK OData and Briefcase evidence adapters.

It compares GPS coordinates and accuracy across independently
identified source observations.

The engine detects:
- Accuracy information loss.
- Coordinate mismatches.
- Accuracy conflicts.
- Missing sources.
- Unresolved source identity.
- OData accuracy-array alignment errors.

Zero accuracy remains valid.

Evidence from different submissions, revisions, field paths or
repeat observations is never reconciled as though it were the
same observation.
