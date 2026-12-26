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
