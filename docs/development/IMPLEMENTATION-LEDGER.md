# ResLab ODK Implementation Ledger

| Work package | Change | Files | Commit | Status |
|---|---|---|---|---|
| ODK-02 build hardening | Docker context exclusions | .dockerignore | Recorded in commit register | Implemented |
| ODK-03-A | Data dictionary | Pending | Pending | Planned |
| ODK-03-B | GPS quality validation | Pending | Pending | Planned |
| ODK-03-C | Scientific measurement metadata | Pending | Pending | Planned |
| ODK-03-D | Submission integrity | Pending | Pending | Planned |
| ODK-03-E | Quality reporting and exports | Pending | Pending | Planned |
| ODK-03-F | Integration contracts | Pending | Pending | Planned |

Update this ledger as implementation occurs.
Never mark planned work as implemented.

| ODK-03-A-R1 | Independent research data-quality package | reslab/research-data-quality/ | Pending commit | Implemented; local tests executed |

| ODK-03-A-R2 | Executable schema, strict values, dictionary geopoints, allowed values, fingerprints and CSV protection | reslab/research-data-quality/ | Pending | 43/43 tests passed; reproducible installation checked |

| ODK-03-B1-R1 | ODK GeoJSON adapter, geometry validation and GIS quality export | reslab/research-data-quality/ | Pending | 65/65 regression tests passed |

| ODK-03-B2-R1 | Original GPS evidence parser and reconciliation engine | reslab/research-data-quality/ | Pending | 99/99 regression tests passed |

| ODK-03-B2-R2 | Original ODK XML extraction, schema mapping, repeat identity and instance verification | reslab/research-data-quality/ | Pending | 115/115 tests; 3/3 eligible real submissions verified |

| ODK-03-B2-R3 | OData, Briefcase and cross-source GPS reconciliation | reslab/research-data-quality/ | Pending | 141/141 tests passed |

| ODK-03-B2-R4 | Live XML, OData and Briefcase GPS reconciliation | reslab/research-data-quality/ | Qualified | 3/3 submissions; 12/12 field comparisons passed |

| ODK-03-C1-A1 | Scientific GPS quality analytics and report generator | reslab/research-data-quality/ | Qualified | 160/160 regression tests passed |

| ODK-03-C1-A2 | Study-level scientific quality indicators | reslab/research-data-quality/ | Qualified | 190/190 regression tests passed |
