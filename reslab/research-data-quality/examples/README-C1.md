# C1 Scientific Quality Analytics

C1-A1 provides a pure scientific GPS quality analytics engine.

Each observation contains:
- identity.submissionId
- identity.fieldPath
- identity.revisionId
- identity.repeatContext (optional)
- latitude and longitude
- optional altitude
- accuracy_m
- accuracy_status

Analytics:
- GPS coverage and completeness.
- Accuracy distributions and percentiles.
- Configurable accuracy bands.
- Potential spatial duplicates.
- Median/MAD spatial outlier screening.
- Reproducible scientific report fingerprints.

Interpretation:
Accuracy bands are configurable operational policies,
not universal scientific standards.

Duplicate locations are review candidates, not proof
of duplicate observations.

Spatial outliers are screening findings, not proof of error.

Missing accuracy is never converted into zero.

Scientific conclusions require study-specific review.
