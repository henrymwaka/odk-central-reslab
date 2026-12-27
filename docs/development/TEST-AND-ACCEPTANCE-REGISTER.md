# ResLab ODK Test and Acceptance Register

## ODK-02 baseline

| Test | Result | Evidence |
|---|---|---|
| PostgreSQL 18.7 connectivity | PASS | Operator terminal receipt |
| Frontend HTTP | PASS | Core acceptance |
| Backend authentication enforcement | PASS | HTTP 401 unauthenticated |
| Redis main | PASS | PONG, port 6379 |
| Redis cache | PASS | PONG, port 6380 |
| Enketo HTTP | PASS | HTTP 200 |
| Public HTTPS | PASS | HTTP 200 |
| ODK-X regression | PASS | HTTP 200 |
| Administrator promotion | PASS | Database role verification |
| XLSForm rendering | PASS | Browser evidence |
| Enketo submission | PASS | Central submission |
| Android online submission | PASS | Central submission |
| Android offline synchronization | PASS | Central submission |
| CSV export | PASS | Three-record export inspected |

## Known baseline data-quality findings

- Three test records exported.
- One record contains two reversed test values.
- Record identifier conventions differ.
- One GPS reading has approximately 131 m accuracy.
- Scientific measurement context is incomplete.

These are findings, not reasons to rewrite historical submissions.

## ODK-03 acceptance

All ODK-03 tests must be added with:
- Test identifier.
- Requirement.
- Test method.
- Expected result.
- Actual result.
- Evidence reference.
- Status.

## ODK-03-A-R1 local acceptance

- Dictionary validation.
- Duplicate variable detection.
- Variable identifier rules.
- Record identifier rules.
- Duplicate record detection.
- Scientific measurement ranges.
- Measurement precision.
- Scientific unit lookup.
- GPS coordinate validation.
- GPS warning policy.
- GPS rejection policy.
- Required variable detection.
- Batch validation.
- Provenance generation.
- CSV mapping.

Executed test results are recorded in the implementation receipt.

### ODK-03-A-R2 final acceptance

- Complete R1/R2 regression suite: 43 passed.
- Failed tests: 0.
- Skipped tests: 0.
- Required dictionary geopoint: PASS.
- Dictionary GPS warning policy: PASS.
- Invalid coordinate rejection: PASS.
- Allowed-values enforcement: PASS.
- Reproducible npm installation: PASS.
- Example dictionary: PASS.

Production integration remains pending.

## ODK-03-B1-R1 final acceptance

- ODK FeatureCollection parsing: PASS.
- Seven geometry type dispatch: PASS.
- Coordinate ordering and range checks: PASS.
- Non-finite coordinate rejection: PASS.
- Polygon closure validation: PASS.
- GeometryCollection recursion: PASS.
- Submission identity and duplicate detection: PASS.
- Field-path reporting: PASS.
- Missing accuracy classification: PASS.
- Explicit accuracy preservation: PASS.
- Altitude separation: PASS.
- GIS export coordinate preservation: PASS.
- Invalid geometry blocking: PASS.
- Full combined R1/R2/B1 tests: 65 PASS, 0 FAIL, 0 SKIP.

Accuracy recovery from original ODK submission evidence
remains a separate integration requirement.

## ODK-03-B2-R1 final acceptance

- Strict ODK geopoint parser: PASS.
- Two-, three- and four-component formats: PASS.
- Zero accuracy preservation: PASS.
- Invalid numeric token rejection: PASS.
- Altitude and accuracy separation: PASS.
- Geotrace accuracy alignment: PASS.
- Geoshape accuracy alignment: PASS.
- Geoshape closure and minimum points: PASS.
- Missing and invalid accuracy classification: PASS.
- Source identity matching: PASS.
- Revision identity requirement: PASS.
- Repeat observation identity: PASS.
- Accuracy conflict detection: PASS.
- Full regression suite: 99 PASS, 0 FAIL, 0 SKIP.

XML extraction and database revision integration are pending B2-R2.

## ODK-03-B2-R2 final acceptance

- XML parser installation and lockfile: PASS.
- Structural group extraction: PASS.
- Namespace-prefixed field extraction: PASS.
- Nested repeat extraction: PASS.
- Repeat identity preservation: PASS.
- Source XML SHA256: PASS.
- Submission definition identity: PASS.
- XML/database instanceID comparison: PASS.
- Missing and malformed XML tests: PASS.
- Complete regression suite: 115 PASS, 0 FAIL, 0 SKIP.
- Real eligible submissions: 3/3 PASS.
- Draft/deleted definition: 1 explicitly excluded.
- Database mutations: NONE.

## ODK-03-B2-R3 acceptance

- OData Point adapter: PASS.
- OData sequence adapter: PASS.
- Briefcase geopoint CSV adapter: PASS.
- Briefcase geotrace and geoshape: PASS.
- Terminal delimiter compatibility: PASS.
- Interior empty-segment rejection: PASS.
- Zero-accuracy export-loss detection: PASS.
- Coordinate mismatch detection: PASS.
- Accuracy conflict detection: PASS.
- Cross-source identity enforcement: PASS.
- Reproducible report fingerprints: PASS.
- Full regression suite: 141 PASS, 0 FAIL, 0 SKIP.

Live OData/Briefcase cross-source reconciliation remains
a separate integration qualification.

## ODK-03-B2-R4 live integration acceptance

- Authenticated OData retrieval: 3/3.
- Native Briefcase export: 3/3.
- Original XML fingerprint verification: 3/3.
- Submission identity matching: 3/3.
- Latitude consistency: 3/3.
- Longitude consistency: 3/3.
- Altitude consistency: 3/3.
- Accuracy consistency: 3/3.
- Total numeric comparisons: 12/12.
- Discrepancies: 0.
- Database modifications: NONE.
- Production deployment: NOT PERFORMED.

## ODK-03-C1-A1 acceptance

- Scientific observation validation: PASS.
- GPS coverage and completeness: PASS.
- Accuracy distributions and percentiles: PASS.
- Configurable accuracy bands: PASS.
- Zero versus missing accuracy: PASS.
- Invalid accuracy classification: PASS.
- Spatial duplicate screening: PASS.
- Haversine distance calculations: PASS.
- Median/MAD outlier screening: PASS.
- Minimum outlier distance enforcement: PASS.
- Reproducible report fingerprints: PASS.
- Complete regression suite: 160 PASS, 0 FAIL, 0 SKIP.
- Clean dependency installation: PASS.
- Real research analytics claims: NOT MADE.
- Production deployment: NOT PERFORMED.

## ODK-03-C1-A2 acceptance

- Study aggregation: PASS.
- Completeness and validity denominators: PASS.
- Duplicate revision exclusion: PASS.
- Enumerator assessment: PASS.
- Enumerator sample-size warnings: PASS.
- Form-level assessment: PASS.
- Daily, weekly and monthly temporal analysis: PASS.
- Sampling-plan coverage: PASS.
- Invalid sampling target rejection: PASS.
- Strict calendar date validation: PASS.
- Timezone-offset support: PASS.
- Reproducible study report: PASS.
- Full regression suite: 190 PASS, 0 FAIL, 0 SKIP.
- Clean dependency installation: PASS.
- Live study assessment: NOT CLAIMED.
- Production deployment: NOT PERFORMED.
