# ADR-001: Official Upstream Fork and ResLab Maintenance

**Status:** Accepted
**Date:** 2026-12-26
**Decision owner:** Henry Mwaka

## Context

ResLab requires an independently maintained ODK Central
distribution with public attribution, traceable modifications
and the ability to integrate future upstream improvements.

A disconnected copy would make upstream synchronization
and provenance more difficult.

## Decision

Maintain a public fork of getodk/central under:

henrymwaka/odk-central-reslab

Keep the official repository as the upstream remote.

Use a release-specific ResLab maintenance branch and
independent feature branches.

Keep deployment secrets and runtime configuration outside
the public repository.

## Consequences

Positive:
- Public attribution of original ResLab work.
- Visible commit and release history.
- Traceable upstream relationship.
- Reviewable feature development.
- Controlled upstream synchronization.

Responsibilities:
- Preserve upstream notices and licence obligations.
- Review upstream changes.
- Test compatibility before upgrades.
- Maintain accurate authorship.
- Avoid publishing private operational data.

## Deployment rule

The running server must use an explicitly pinned and
qualified commit. A GitHub push does not deploy software.
