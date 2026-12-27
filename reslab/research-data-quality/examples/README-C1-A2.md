# C1-A2 Study-Level Quality Indicators

C1-A2 aggregates normalized research submissions into
study-level scientific quality indicators.

## Submission contract

Each submission must include:

- identity.submissionId
- identity.revisionId
- formId
- submittedAt (ISO date)
- requiredFields[]
- enumeratorId (optional)
- stratumId (optional)
- gpsObservations[] (optional)

Each required field has:
- fieldId
- status: VALID, MISSING or INVALID

## Indicators

- Study field completeness and validity.
- Valid GPS observation coverage.
- Enumerator-level collection summaries.
- Form-level field completeness.
- Daily, weekly and monthly trends.
- Sampling-plan target coverage by stratum.

## Scientific safeguards

Enumerator summaries are not rankings.

Small samples are flagged.

Missing values and invalid values have separate denominators.

Sampling coverage is assessed only against an explicitly
provided sampling plan.

Target attainment is not proof of representative sampling.

The system does not infer sampling design or scientific
validity from submission counts alone.

All study reports include reproducible SHA256 fingerprints.
