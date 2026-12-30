# ResLab ODK Master Engineering Guide

**Project:** ResLab ODK
**Maintainer:** Henry Mwaka
**GitHub identity:** henrymwaka
**Author email:** shaykins@gmail.com
**Upstream:** https://github.com/getodk/central
**ResLab repository:** https://github.com/henrymwaka/odk-central-reslab
**Production hostname:** https://odk.reslab.dev
**Current source baseline:** ODK Central v2026.4.1
**Baseline commit:** c0c6a0b3670f9f9a104649fcaaa1e97e540e8766
**Guide status:** Initial controlled revision
**Last updated:** 2026-12-26

## 1. Purpose and ownership

ResLab ODK is the ResLab-maintained distribution and extension
programme based on the official ODK Central project.

The upstream project remains attributable to its original
contributors and maintainers. ResLab modifications, original
features, documentation and releases must identify their actual
authors and retain all applicable upstream notices and licences.

The project is maintained by Henry Mwaka under the GitHub
identity henrymwaka.

## 2. Repository strategy

Official upstream:
https://github.com/getodk/central

Public ResLab fork:
https://github.com/henrymwaka/odk-central-reslab

Git remotes:
- origin: ResLab public fork
- upstream: official ODK repository

Maintenance branch:
reslab/2026.4.x

Feature branches:
feature/odk03-*

The upstream master and next branches must remain distinguishable
from ResLab maintenance and feature branches.

Upstream changes are fetched, reviewed, integrated and qualified.
They must never be blindly merged into the deployed release.

## 3. Licensing and attribution

Preserve upstream copyright notices, licence files and notices.

ResLab original modifications must carry accurate author and
contribution attribution.

Do not claim authorship of upstream functionality.

Confirm applicable licensing and notice obligations before
redistributing modified builds.

## 4. Deployment architecture

Host: mail.reslab.dev

Project:
 /home/shaykins/Projects/odk-central

Public endpoint:
 https://odk.reslab.dev

Local application origin:
 http://127.0.0.1:8030

TLS termination:
 Cloudflare

Tunnel:
 reslab-tunnel

Docker Compose project:
 odk-central

Dedicated Docker network:
 odk-central_default

Approved network allocation:
 10.203.40.0/24

Database:
 Dedicated PostgreSQL 18.7

Existing ODK-X:
 odkx.reslab.dev, independently routed.

Deployment secrets and runtime configuration are not public
source artefacts.

## 5. Verified implementation baseline

The following milestones have been demonstrated through
operator-provided terminal output and application evidence.

### RESLAB-ODK-01 and RESLAB-ODK-02

- Official ODK Central v2026.4.1 source pinned.
- Backend source pinned.
- Deployment configuration and container images prepared.
- Local application services started.
- PostgreSQL 18.7 operational.
- Frontend and backend responding.
- Redis main operational on port 6379.
- Redis cache operational on port 6380.
- Enketo operational.
- Cloudflare ingress added and activated.
- Public HTTPS access operational.
- Administrator account created and promoted.
- Project created: ResLab Field Data Collection Pilot.
- XLSForm uploaded and rendered.
- Enketo web submission received.
- Android App User configured.
- Android online submission received.
- Android offline submission synchronized.
- Three submissions exported to CSV.

The three test submissions are retained as baseline acceptance
evidence. They are not production research data.

### Data-quality observations

The baseline CSV contains three records and 35 columns.

Observed issues:
- One test record has mismatched test values in two fields.
- Record identifiers are not standardized.
- One GPS reading has approximately 131 metres accuracy.
- Scientific measurement context needs stronger definition.

These observations motivate ODK-03. Historical submissions
must remain unchanged.

## 6. Milestone register

| Milestone | Description | Status |
|---|---|---|
| ODK-01 | Source acquisition and release pinning | Completed |
| ODK-02 | Deployment and local activation | Completed |
| ODK-02 | Public HTTPS and administrator onboarding | Completed |
| ODK-02 | Web and Android collection | Demonstrated |
| ODK-02 | Offline synchronization | Passed |
| ODK-03 | Research data quality and field intelligence | Initiated |

Production admission remains HOLD.

## 7. Implementation ledger

Every change must record:
- Work package identifier.
- Problem and intended outcome.
- Files added, changed or removed.
- Upstream impact.
- ResLab-specific impact.
- Author and commit.
- Tests executed.
- Evidence location.
- Deployment status.
- Remaining limitations.

## 8. Commit register

See development/COMMIT-REGISTER.md.

Commits must use accurate author identity and signed commits.
Never rewrite published history without documented approval.

## 9. Testing and acceptance

See development/TEST-AND-ACCEPTANCE-REGISTER.md.

Distinguish:
- IMPLEMENTED
- TESTED
- QUALIFIED
- DEPLOYED
- PRODUCTION APPROVED

A successful browser response is not equivalent to complete
production qualification.

## 10. RESLAB-ODK-03 scope

See development/RESLAB-ODK-03-ROADMAP.md.

Initial priorities:
- Research data dictionary.
- Standardized record identifiers.
- Configurable GPS quality validation.
- Scientific measurement metadata.
- Submission integrity and duplicate detection.
- Data-quality reports and structured exports.
- Integration contracts.

## 11. Upstream synchronization

Maintain the upstream remote.

For each upstream release:
1. Fetch official refs and tags.
2. Review release notes and source changes.
3. Compare upstream with the ResLab maintenance branch.
4. Identify conflicts and affected customizations.
5. Integrate on a dedicated upgrade branch.
6. Run regression and security tests.
7. Document the decision and evidence.
8. Release only after qualification.

## 12. Security and data governance

Never publish:
- .env files or passwords.
- Private keys or DKIM secrets.
- Cloudflare tunnel credentials.
- Production database dumps.
- Private submission data.
- User authentication hashes.

Use synthetic data for public acceptance fixtures.

Review all new files before committing and pushing.

## 13. Release and deployment controls

Every deployment must identify:
- Source commit.
- Release tag.
- Image identities.
- Configuration manifest.
- Database migration state.
- Test results.
- Backup reference.
- Rollback procedure.
- Operator authorization.

No production deployment is authorized merely because a
feature branch or automated test passes.

## 14. Integration boundaries

ODK Central owns collection, forms, users, projects and
submission management.

ResLab Field Intelligence owns higher-level research
analytics, scientific validation, geospatial interpretation
and AI-assisted reporting.

USIS and NARO-LIMS integrations must use documented,
versioned interfaces.

Do not turn the upstream ODK application into a collection
of unrelated independent applications.

## 15. Outstanding qualification

- Backup automation and restoration.
- SMTP delivery.
- Security review.
- Sustained-load testing.
- Data-quality feature implementation.
- Upstream synchronization procedure.
- Master Programme Register reconciliation.
- Production admission.

## 16. Change history

### 2026-12-26 - Initial guide

Established the ResLab public fork strategy, deployment
baseline, acceptance history, ODK-03 scope and engineering
accountability requirements.

Update this guide with every accepted milestone.

## 17. RESLAB-ODK-03-A-R1 implementation

Initial standalone research data-quality package:

`reslab/research-data-quality/`

The package includes:
- Versioned dictionary JSON Schema.
- Variable identifier validation.
- Scientific unit registry.
- Measurement range and precision checks.
- Configurable GPS quality assessment.
- Record and batch validation.
- Provenance metadata.
- CSV export mapping.
- Synthetic agricultural soil dictionary.
- Node built-in regression tests.

The package is independent of ODK Central database migrations
and does not modify historical submissions.

Its initial runtime requirement is Node.js >=20.

Backend integration remains pending separate qualification.

## 19. RESLAB-ODK-03-A-R2 qualification

R2 implements executable JSON Schema validation, strict
scientific value types, dictionary-level geopoint validation,
study-specific GPS quality policies, allowed-values
enforcement, immutable dictionary snapshots, SHA256
fingerprints, provenance integrity and spreadsheet-safe
CSV text exports.

Final regression suite:
43 tests passed, zero failed, zero skipped.

The synthetic agricultural soil dictionary passed validation.

R2 is independently tested and reproducibly installable
using its package lockfile.

Status: LOCALLY QUALIFIED.
ODK Central backend integration: NOT YET IMPLEMENTED.
Production deployment: NOT PERFORMED.
Production admission: HOLD.

## 20. RESLAB-ODK-03-B1-R1 GeoJSON adapter

Implemented the independent ODK GeoJSON quality adapter in:

`reslab/research-data-quality/src/geojson.js`

Supporting geometry validation:

`reslab/research-data-quality/src/geojson-validation.js`

Capabilities:
- ODK-style FeatureCollection inspection.
- Seven standard GeoJSON geometry types.
- Coordinate range and dimensional validation.
- Polygon ring closure checks.
- Recursive GeometryCollection validation.
- Submission identity and field-path reporting.
- Duplicate submission identifier detection.
- Separate GPS accuracy evidence classification.
- GIS-ready quality-annotated exports.

Synthetic acceptance:
- Four features processed.
- Four features passed.
- Three features without supplied accuracy.
- Zero failed features.

The synthetic fixture includes an explicit accuracy_m property.
This is not claimed to be a property emitted by the standard
ODK Central GeoJSON endpoint.

The inspected upstream extraction functions convert ODK
geopoint, geotrace and geoshape values into GeoJSON.
The inspected standard extraction path does not preserve
the original GPS accuracy as an explicit GeoJSON property.

B1 regression suite: 65 passed, zero failed, zero skipped.

The adapter does not modify upstream extraction SQL,
backend source, submission records or production databases.

Production integration remains pending.

## 21. RESLAB-ODK-03-B2-R1 original GPS evidence engine

B2-R1 introduces independent parsing and reconciliation of
original ODK GPS evidence.

Implementation modules:

- reslab/research-data-quality/src/odk-geopoint.js
- reslab/research-data-quality/src/odk-geo-sequence.js
- reslab/research-data-quality/src/odk-accuracy.js
- reslab/research-data-quality/src/gps-reconciliation.js

Capabilities:
- Strict two-, three- and four-component ODK geopoint parsing.
- Latitude and longitude validation.
- Separate altitude and accuracy preservation.
- Zero accuracy preservation.
- Repeatable geotrace and geoshape accuracy alignment.
- Geoshape minimum point count and ring closure.
- Missing and invalid accuracy classification.
- Multi-source accuracy reconciliation.
- Submission, field-path, revision and repeat-index identity matching.
- Explicit conflict and unresolved identity reporting.

Acceptance:
99 regression tests passed.
Zero failed.
Zero skipped.

XML extraction and live ODK source integration remain
separate work packages.

No upstream backend source, database migration or production
submission was modified.

Production admission remains HOLD.

## 22. RESLAB-ODK-03-B2-R2 XML evidence extraction

B2-R2 implements original ODK submission XML extraction
using the independently maintained ResLab package.

XML parser: htmlparser2.

Capabilities:
- Read-only extraction of original submission XML.
- Namespace-aware XML field resolution.
- Form-definition and schema-specific field mapping.
- Structural group support.
- Nested repeat-group observation identity.
- Four-component geopoint recovery.
- Zero accuracy preservation.
- XML SHA256 fingerprinting.
- Database/XML instanceID comparison.
- Exact submission definition provenance.

Real ODK verification:
- Four definitions accounted for.
- Three eligible submissions extracted.
- Three successful XML instanceID comparisons.
- Three geopoint observations successfully recovered.
- One draft/deleted definition explicitly excluded.
- Zero extraction failures.

The original XML remains unchanged.
Raw XML is not written to diagnostic logs or receipts.

The verified source hashes are recorded in:
reslab-deployment/DIAGNOSTICS/ODK03-B2-R2/RECEIPT.txt

Historical revision and nested repeat coverage is additionally
qualified using synthetic fixtures.

No ODK backend source, database schema or production record
was modified.

Production integration remains pending.
Production admission remains HOLD.

## 23. RESLAB-ODK-03-B2-R3 cross-source GPS reconciliation

B2-R3 introduces independent ODK OData and Briefcase
evidence adapters, coordinate comparison and cross-source
GPS evidence reconciliation.

Implementation:
- odk-odata-evidence.js
- odk-briefcase-evidence.js
- gps-coordinate-reconciliation.js
- gps-cross-source-reconciliation.js
- gps-reconciliation-report.js

Capabilities:
- OData Point and sequence normalization.
- Briefcase geopoint CSV column recovery.
- Briefcase geotrace and geoshape accuracy recovery.
- ODK terminal semicolon compatibility.
- Coordinate and altitude comparison.
- Accuracy conflict detection.
- Export-loss classification.
- Submission, revision, field and repeat identity checks.
- Reproducible report fingerprints.
- Zero accuracy preservation.

Known upstream behaviour:
ODK geotrace/geoshape OData conversion can transform
zero accuracy into null through its truthiness fallback.
ResLab detects this as ACCURACY_LOST when original
evidence is available for comparison.

Acceptance:
141 regression tests passed.
Zero failed.
Zero skipped.
Clean dependency installation verified.

Evidence boundary:
OData and Briefcase adapters qualified against upstream
source contracts and synthetic fixtures.
Real XML extraction previously verified against three
eligible ODK submissions.
Real OData and Briefcase exports have not yet been
cross-reconciled against those same submissions.

No upstream backend modifications.
No database modifications.
No production deployment.
Production admission remains HOLD.

## 24. RESLAB-ODK-03-B2-R4 live integration qualification

B2-R4 successfully completed three-source reconciliation
against three eligible submissions from the live ResLab
Field Data Collection Pilot.

Live sources:
1. Original ODK submission XML.
2. Authenticated ODK Central OData.
3. Native ODK Central Briefcase CSV ZIP.

Verified:
- Three original XML fingerprints.
- Three authenticated OData records.
- Three Briefcase records.
- Three matching submission identities.
- Three matching latitude values.
- Three matching longitude values.
- Three matching altitude values.
- Three matching GPS accuracy values.

Acceptance: 12/12 numeric field comparisons passed.

Comparison tolerances:
- Latitude: 0.000000001 degrees.
- Longitude: 0.000000001 degrees.
- Altitude: 0.000001 metres.
- Accuracy: 0.000001 metres.

No discrepancies were detected.

The Briefcase and OData evidence artifacts are retained
in the project's tmp/odk03-b2-r4 directory.
Their SHA256 hashes are preserved in the acceptance receipt.

No raw XML, passwords or session credentials are included
in the committed documentation.

No upstream source modifications.
No database modifications.
No production deployment.
Production admission remains HOLD.

## 25. RESLAB-ODK-03-C1-A1 scientific quality analytics

C1-A1 establishes the scientific GPS quality analytics layer.

Implementation:
- reslab/research-data-quality/src/scientific-quality.js
- reslab/research-data-quality/src/scientific-quality-report.js
- reslab/research-data-quality/test/scientific-quality.test.js
- reslab/research-data-quality/examples/README-C1.md

Capabilities:
- GPS observation completeness.
- Accuracy distributions, mean, median and 90th percentile.
- Configurable accuracy classifications.
- Separate valid, missing and invalid accuracy states.
- Zero accuracy preservation.
- Spatial duplicate-location screening.
- Haversine distance calculations.
- Median/MAD spatial outlier screening.
- Configurable minimum outlier distance.
- Reproducible scientific report fingerprints.

Scientific interpretation safeguards:
- Accuracy thresholds are configurable study policies.
- Duplicate locations are review candidates, not automatic errors.
- Spatial outliers are screening findings, not proof of error.
- Insufficient sample sizes are explicitly identified.
- Missing and invalid accuracy are never converted into zero.

Qualification:
160 regression tests passed.
Zero failures.
Zero skipped.
Clean dependency installation verified.

C1-A1 tests use synthetic observations.
No live research quality score is claimed from the
three B2-R4 pilot submissions.

No upstream ODK changes.
No database changes.
No production deployment.
Production admission remains HOLD.

## 26. RESLAB-ODK-03-C1-A2 study-level scientific quality

C1-A2 introduces study-level research quality aggregation.

Implementation:
- reslab/research-data-quality/src/study-quality.js
- reslab/research-data-quality/src/study-quality-report.js
- reslab/research-data-quality/test/study-quality.test.js
- reslab/research-data-quality/examples/README-C1-A2.md

Capabilities:
- Study-level submission aggregation.
- Required-field completeness and validity indicators.
- GPS observation coverage.
- Enumerator-level collection summaries.
- Explicit minimum sample-size warnings.
- Form-level field quality assessment.
- Daily, weekly and monthly temporal trends.
- Sampling-plan coverage by stratum.
- Duplicate submission revision detection and exclusion.
- Strict calendar date validation.
- Reproducible study report fingerprints.

Scientific safeguards:
- Missing and invalid field values use separate denominators.
- Duplicate revisions do not inflate study aggregates.
- Enumerator assessments are not automatic rankings.
- Sampling targets do not establish representativeness.
- Unconfigured sampling plans are explicitly identified.
- Insufficient sample sizes are reported.
- Scientific validity is not inferred from collection performance.

Qualification:
190 regression tests passed.
Zero failures.
Zero skipped.
Seven public APIs verified.
Clean installation independently repeated.

C1-A2 tests use synthetic study observations.
No live study-level research assessment is claimed.

No upstream ODK modifications.
No database modifications.
No production deployment.
Production admission remains HOLD.

## 27. RESLAB-ODK-03-PREVIEW-01 isolated preview environment

Disposition: PREVIEW_ACCEPTED_PRODUCTION_HOLD

### Deployment architecture

- Host: mail.reslab.dev
- Public preview: https://odk-preview.reslab.dev
- Preview origin: 127.0.0.1:8031
- Production origin: 127.0.0.1:8030
- Docker Compose project: odk-preview
- Independent database: PostgreSQL 18.7
- Internal application network: 10.203.41.0/24
- Preview nginx ingress network: 10.203.42.0/24
- Cloudflare tunnel: reslab-tunnel
- Restricted reviewer access: Cloudflare Access
- Connector-side JWT validation: required
- Production application containers: unchanged

### Implementation identity

- Parent baseline: 8d9b27c64873d84a22893375bcbdfb064139c2b8
- Frontend baseline: 5a7f8275cb3c6bc2b206d7bb43ab05050eed8bf3
- Preview image: odk-preview-frontend:c1-b1-a1-r3
- Preview image ID: sha256:bfa0c197218943f78381a5e29a4f5e35615359d4919c03d2903073365a6a467d
- Candidate source manifest SHA256: 8b22b55aa9cd95c5038ffaebf4607327078856bdf81fbdee521299f7b2dc3c11
- Candidate build manifest SHA256: b1745f3425a86c685b7c38ac35219f1f6c09e88acd131b57ccdd71cea2aae8cc
- Protected ingress configuration SHA256: 0f1439b98231511fbaf2f377a6cb30948e5021d0f5eb0a706d4a801fbc8eddb9
- Preview acceptance receipt SHA256: 62565ede8919639d71e5141edef041c73d36d58bf06a196d1c5649589d53850c

### Operational configuration

Preview services use independently generated database
credentials and application secrets. Production database
volumes and credentials are not reused.

The preview was assembled using pinned installed ODK
base images and the checksum-qualified frontend build.
Frontend file readability was corrected in the preview
image without changing application asset content.

The shared Cloudflare connector was transitioned using
a temporary replica. Primary readiness was verified,
production application containers were preserved, and
the temporary replica was subsequently retired.

Runtime credentials and protected configuration are
maintained privately on the host.

### Browser acceptance

- Authorized demonstration project: ID 1
- Scientific Quality dashboard: operator-attested visual acceptance
- Data scope: synthetic demonstration data only
- Live scientific quality analytics: not yet integrated
- Production research data: not connected

### Remaining production qualification

The strict frontend regression gate is not satisfied.

Latest full regression:
- 3535 successful tests
- 1 failed test
- 10 skipped tests

Remaining failure: SubmissionList pagination,
should change the page size; 4000ms timeout.

Frontend lint, targeted dashboard tests and frontend
build passed. Prior intermittent upstream regression
timeouts were observed.

Preview acceptance does not constitute production
release qualification. The candidate remains preserved
and unpublished pending its strict acceptance gate.

### Next implementation milestone

RESLAB-ODK-03-C1-B1-A2: read-only live scientific quality
analytics integration in the isolated preview.

Production deployment: NOT PERFORMED.
Production admission: HOLD.

Recorded: 2026-12-28T12:05:24+00:00

## 28. ODK03-C1-B1-A2 live scientific quality acceptance

Registration: ODK03-C1-B1-A2-LIVE-PREVIEW-20261228

Date: 2026-12-28

Disposition: LIVE_PREVIEW_ACCEPTANCE_PASS_HOLD

### Implementation

Bounded authenticated read-only scientific assessment of
current ODK OData submissions from one published Form.

Existing scientific and study analytics engines are reused
through the ResLab integration adapter.

Capabilities:

- Expected field completeness and observed-value validity.
- GPS coverage and accuracy distribution.
- Potential duplicate-location and spatial outlier screening.
- Submitter and daily submission activity.
- Machine-readable JSON assessment export.
- Input and report reproducibility fingerprints.
- Explicit loading, empty, error and unsupported-scope states.

### Accepted qualification

- Scientific adapter: 17/17 PASS.
- Targeted browser regression: 8/8 PASS.
- Application ESLint: PASS.
- Vite frontend build: PASS.
- Build inventory: 264 files.
- Protected isolated preview activation: PASS.
- Served dashboard asset integrity: PASS.
- Cloudflare Access challenge: PASS.
- Production container non-interference: PASS.
- Live synthetic OData inventory: 5 submissions.
- Dashboard visual acceptance: PASS.
- JSON assessment export acceptance: PASS.

### Live scientific results

- Expected field observations: 10.
- Valid observations: 8.
- Missing observations: 2.
- Invalid observed values: 0.
- Expected field completeness: 80%.
- Observed field validity: 100%.
- GPS coverage: 80%.
- Median GPS accuracy: 11.5 metres.
- Potential duplicate pairs: 3.
- Potential spatial outliers: 1.
- Submitter ranking suppressed for insufficient sample size.
- Sampling-plan assessment not configured.

### Evidence and reproducibility

Host: mail

Checkpoint:

`/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A2/A2-CHECKPOINT-20261228T132800Z`

Checkpoint manifest SHA256:

`c4ba06db40e8d5d747955cc3bbcd5c5894b90ed996b24c65b9068a08732d589c`

Exported JSON file SHA256:

`b5647b3c15f16f3e9b627b746ae1bf582127daeddf2acc7b945af615e1bc58d5`

Embedded input fingerprint:

`3996f8377d2477abf28dce83b1804ad5e3b3f702839d9ffd8f4c18cd55af018e`

Embedded report fingerprint:

`eb8dd8b51c939fd11277f152ff5d1a7de6aacf57226dfb74cfb765f92870fbc7`

Frontend baseline:

`5a7f8275cb3c6bc2b206d7bb43ab05050eed8bf3`

Qualified preview image:

`sha256:a2018f3a1e1153f13346f13cd0dae6c49db4863a8514d93cd710df287769b461`

Preview endpoint:

https://odk-preview.reslab.dev/projects/1/scientific-quality

### Scientific and engineering limitations

- Current OData snapshot, not immutable submission XML evidence.
- Assessment bounded to 500 submissions from one published Form.
- Repeat groups, encrypted records and conditional required-field
  interpretation remain outside the qualified scope.
- Type-level validity does not establish full XLSForm constraint
  compliance or scientific protocol compliance.
- Dashboard expected-field validity terminology requires clearer
  denominator disclosure.
- Study-level nonvalid GPS counts must be distinguished from
  detailed missing-coordinate and invalid-geometry counts.
- Duplicate and outlier indicators are screening flags,
  not confirmed scientific anomalies.
- Independent embedded fingerprint recomputation remains pending.
- Complete frontend regression remains NOT QUALIFIED.
- Signed frontend source publication remains PENDING.

### Proposed successor

RESLAB-ODK-03-C1-B1-A3:
Scientific Mapping and Spatial Intelligence.

Reuse existing ODK mapping architecture and accepted scientific
analytics engines. A3 is not yet qualified or admitted.

### Admission boundary

The isolated A2 preview is accepted for the documented
synthetic scientific assessment scope.

No production deployment, frontend release-baseline promotion
or parent submodule pointer update is authorized.

Production admission: HOLD.

## 29. RESLAB-ODK-03-C1-B1-A3 Scientific Mapping and Spatial Intelligence

Registration: ODK03-C1-B1-A3-SPATIAL-ACCEPTANCE

Date: 2026-12-28

Disposition: PREVIEW_BROWSER_ACCEPTANCE_PASS_HOLD

### Implementation

Integrated scientific spatial review into the existing ODK Central
Scientific Quality dashboard using the existing OpenLayers dependency.

Capabilities:

- Local latitude/longitude map without third-party basemap requests.
- GPS accuracy bands and uncertainty visualization.
- Missing GPS identification.
- Potential duplicate-location screening.
- Potential spatial outlier screening.
- Map-to-submission navigation.
- Accuracy, duplicate and outlier filtering.
- Explicit GeoJSON coordinate export.

### Qualification

- Offline contracts: 27/27 PASS.
- Targeted browser tests: 8/8 PASS.
- Frontend ESLint: PASS.
- Frontend build: PASS.
- A2 fingerprint preservation: PASS.
- GeoJSON privacy and coordinate-order tests: PASS.
- Protected A3 preview activation: PASS.
- Cloudflare Access verification before and after activation: PASS.
- Served JavaScript and CSS integrity: PASS.
- Production container non-interference: PASS.
- Operator browser visual acceptance: PASS.

### Browser acceptance

Operator visual acceptance confirms four mapped locations
from five synthetic ODK submissions, with one missing GPS observation.

Expected spatial indicators:

- GPS coverage: 80%.
- Median GPS accuracy: 11.5 metres.
- Potential duplicate pairs: 3.
- Potential spatial outliers: 1.
- GeoJSON expected feature count: 4.

Independent inspection of the downloaded GeoJSON artifact remains pending.

### Signed source publication

Frontend repository:
https://github.com/henrymwaka/central-frontend-reslab

Frontend branch:
feature/reslab-odk03-a3-spatial-intelligence

Frontend commit:
5c5c02434bd163f33e0245deb83704536ed488f2

Commit signature: VERIFIED.
Remote publication: VERIFIED.

### Remaining limitations

- Duplicate and outlier flags are screening results, not confirmed errors.
- Spatial representativeness is not established by GPS coverage alone.
- Complete frontend regression remains NOT QUALIFIED.
- Independent GeoJSON artifact inspection remains pending.
- Production release admission remains held.

### Successor

RESLAB-ODK-03-C1-B1-A4:
Study Configuration and Sampling Intelligence.

A4 will introduce study definitions, sampling frames, strata,
sample targets, protocol-specific requirements and configurable
scientific compliance rules.

A4 must reuse the accepted A2/A3 engines.

Production deployment: NOT PERFORMED.
Production admission: HOLD.

## A4-R3-R1 and A4-R4: study registry backend qualification

- Backend baseline: e8e79703763fb06713b939f74fe010f51b39255f.
- R3 installed-source tests: 8/8 PASS; disposable PostgreSQL schema and destructive downgrade protection: PASS.
- R4 upstream migration chain and authenticated HTTP tests: 10/10 PASS.
- Qualified project-scoped immutable protocol history, independent review, audit attribution and concurrent version protection.
- Initial service comparison raised a discrepancy; cause not established. Final inventory and current inventory matched the baseline exactly. Disposable database removed.
- Complete upstream regression, data retention/project purge lifecycle, sampling semantics, frontend integration and signed source publication remain pending.
- Acceptance evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/backend-evidence/A4-R4-FINAL-R5-20261229T001450Z`.
- Acceptance manifest SHA-256: `27c8bdb8b7dfb99bf4b3916ac3aaa55f83f26863a3ca98dda4cd8c5a1f11559e`.
- Production admission: **HOLD**. No deployment performed.

## A4-R5 and A4-R6: study workbench and live sampling compliance

- R5: 4 offline contract tests, 6 browser tests, application lint and Vite build PASS.
- R6: latest approved protocol hash revalidated, explicit Form/version/unit/stratum binding, exclusive planned-unit credit, rule applicability counters, bounded full current OData snapshot and JSON report fingerprints.
- R6: 10 offline tests and 2 targeted browser rejection-path tests PASS; application lint and build PASS.
- R5 manifest SHA-256: `af219aa2e91a6692d02bd294e620e5398f7e630ae4d2578d305dd4d6c296a926`.
- R6 manifest SHA-256: `44773a3b04c77c001eac43524abaa64a2ffb2d1914ff764757106ebb67824fd9`.
- R6 evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/A4-R6-QUALIFICATION-20261229T003740Z`.
- Integrated authorized preview exercise, preview database migration, signed frontend/backend source publication and complete regressions remain pending.
- Production admission: **HOLD**. Production and existing A3 preview unchanged.

## A4 integrated preview: live sampling acceptance

- Preview-only service and nginx images qualified and activated; backup replayed in a networkless disposable PostgreSQL instance.
- Backend image: `sha256:16b1b1f014b1c4484add07501987316f6235cf09395c461e5927d1cfd2acc86e`.
- Frontend image: `sha256:dbb301b54ae329e2ec41c71874183c3b78651e2d48133db5b7011a76dfd58e78`.
- Synthetic preview project: https://odk-preview.reslab.dev/projects/2/scientific-quality.
- Nine synthetic current OData records: 4 planned target, 2 credited, 2 outstanding; seven mutually exclusive exclusions, including two duplicates.
- Required rule validity: 13/15 (86.7%); one unknown applicability, two not applicable. Independent actor approval and self-approval rejection verified.
- Browser report export exact comparison against independently recomputed live assessment: PASS. Report SHA-256: `5b35069c280b5843dbb47fff786b5e8270146a9ba26f3679a6ac8aa193339e35`.
- Evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/A4-INTEGRATED-PREVIEW-20261229T084125Z`; acceptance manifest SHA-256: `2d5af7232d57b4e8f159c6dbcbf2e22e52642911c7198d2138e761a3dd15ef59`.
- A3 rollback images and preview database backup preserved. No destructive downgrade.
- Complete frontend/backend regressions and signed source publication remain outstanding. Production admission: **HOLD**.

## A4-R7-R1 and R7-R2: programme assessment backend qualification

- R7-R1 independent programme intelligence engine: 17 tests passed (retained accepted evidence; not rerun).
- R7-R2: 10 new HTTP tests passed using the pinned Central backend and isolated, socket-only disposable PostgreSQL.
- The project-scoped endpoint accepts only study/protocol identifiers, obtains latest independently approved protocols and current published-form OData internally, and validates scope, fingerprint and source stability.
- Authorization follows project management and form/submission read permission checks. Actor-linked audit records contain aggregate/report fingerprints, not submission data.
- Programme totals use separate study/form assessments, weighted applicable required-rule counts and non-compensating stratum deficits. Shared forms are rejected. No unique cross-study participant count or geographic comparison is inferred.
- Current data is optimistically rechecked, not a durable historical or transaction-wide snapshot. Limits: ten studies, 500 submissions per form and 8 MiB per serialized OData response.
- Evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/A4-R7/evidence/R7-R2-QUALIFICATION-20261229T173117Z-liLgvI`; qualification manifest SHA-256: `aa6ac9a5a6cc375e75c88b0048b5a4b19c2b4c54f962daf5fdf0caed9ebb5df4`.
- A4 integrated preview and production service inventories preserved. Programme workbench, expanded regression, signed frontend/backend source publication and R7 preview activation remain pending. Production admission: **HOLD**.

## A4-R7-R3: programme intelligence workbench qualification

- Programme workbench integrated into the existing Scientific Quality view; authenticated server-derived programme reports with latest approval rechecks, selection-bound response validation and explicit unavailable geography/comparability.
- Installed utility tests: 17 PASS. New targeted browser tests: 5 PASS (registry, approval eligibility, supersession and failure paths). Frontend ESLint and production bundle build: PASS.
- Accepted A4 and R7-R1/R2 suites were not rerun. Preview and production container inventories remained unchanged during qualification.
- Evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/A4-R7/evidence/R7-R3-QUALIFICATION-hBTiezgH`; qualification manifest SHA-256: `c7bb56b4c8492f8912735f8011ffd6c84e78dd8eb3f070cbabd19f0ccc4b1001`.
- Live browser endpoint integration, expanded comparison, full regression and signed frontend/backend source publication remain pending. Production admission: **HOLD**.

## A4-R7-R4: comparative scientific analytics and geographic intelligence

- Added pairwise descriptive comparisons of study sampling completion, credited submissions, exclusions, completeness and stratum identifiers. Aligned stratum identifiers are not evidence of equivalent sampling frames or scientific methods; no pooling or significance claims are made.
- Added approved-protocol geopoint reads through existing project-scoped ODK APIs. Geographic summaries include coverage, aggregate spherical centroid, circular longitude bounds, median accuracy and spatial spread. Centroids and bounds are suppressed below five valid locations.
- R7-R4 exports contain aggregate geographic summaries only, not individual coordinates or submission identifiers. Geographic reads are separate current OData snapshots and may differ from the programme assessment snapshot.
- Targeted utility tests: 19 PASS. Targeted browser tests: 2 PASS. Frontend ESLint and production bundle build: PASS. No backend source, database, preview or production service changed.
- Live geographic OData acceptance with real approved studies, complete regression, preview deployment and release readiness remain pending. Evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/A4-R7/evidence/R7-R4-QUALIFICATION-UTRfHNgT`; qualification manifest SHA-256: `de8dfaca87b9850e2cead27b46be00202dd61b06014de7c5e9405eefd100df54`. Production admission: **HOLD**.

## A4-R7-R5: scientific reporting and reproducibility

- Added a project-scoped scientific report with programme and per-study sampling, rule checks, strata, descriptive comparisons and source provenance; server content hash checked before export.
- Portable JSON includes only aggregate geographic coverage counts, not coordinates, centroid bounds, distances or individual submission identifiers. Geographic reads are separately timed and are not the programme sampling snapshot.
- A canonical SHA-256 binds report contents and local verification recomputes the derived summary. Fingerprints do not establish authenticity or reproduce raw submissions. Standalone escaped HTML provides a print-ready rendering of the same verified report.
- R7-R5 targeted unit tests: 18 PASS; targeted browser tests: 4 PASS; full frontend lint and production bundle build: PASS. Accepted predecessor tests retained without replay. No backend or deployment changes.
- Integrated protected preview, live multi-study geographic reporting, browser export acceptance, complete regression and signed source publication remain pending. Evidence: `/home/shaykins/Projects/odk-central/tmp/ODK03-C1-B1-A4/A4-R7/evidence/R7-R5-QUALIFICATION-t2HV8NnT`; qualification manifest SHA-256: `83fb199b83ef68b421f5dc479b31d2bca8a389aa08f94820f37f6425a883dbe2`. Production admission: **HOLD**.
