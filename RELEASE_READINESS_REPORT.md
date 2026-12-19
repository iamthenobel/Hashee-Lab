# Hashee Lab — Beta Release Readiness Report

**Assessment: NOT READY for public launch.**  
**Evidence date:** 19 December 2026.  
This is a repository-level assessment. No live staging deployment, external service configuration, or manual beta execution is claimed.

## Current assessment

| Area | Status | Evidence / outstanding work |
|---|---|---|
| Staging isolation design | Partially implemented | Separate Render blueprint and Cloudflare preview target defined; staging Neon branch, auth tenant, preview deployment, and access gate still require operator setup |
| Production-data guard | Implemented in backend configuration | Staging startup rejects matching production/staging Neon Auth or Data API endpoints; must be exercised with real staging settings |
| Feedback intake | Implemented; configuration pending | Staging-only endpoint, validation, rate limiting, and Data API persistence coded; migration and anon INSERT-only JWT still require setup |
| Feedback privacy | Implemented in schema and UI | No dedicated email/contact/IP/account-ID fields or uploads; free-text is not PII-scanned, so user warning and review are required. Verify actual grants after migration |
| Feedback triage | Documented | Status/owner/resolution fields and SQL workflow defined; no in-app admin console |
| Feedback abuse control | Partial | Per-process in-memory limit is implemented; configure a Cloudflare edge rule before invitations for distributed enforcement |
| Automated tests | Added | Schema, categories, severity, unknown fields, lengths, route sanitization, and trimming tests; current branch CI must confirm |
| Product regression | Not executed | Requires staging deployment, synthetic accounts, supported devices, and independent scientific references |
| Scientific sign-off | Not complete | Qualified reviewer must verify representative calculations and AI limitations |
| Security sign-off | Not complete | Verify staging access gate, secrets, RLS, upload handling, auth boundaries, and absence of production connectivity |
| Operations | Not complete | Alerting, rollback, restore/reset drill, support ownership, and seven-day metrics require live evidence |

## Blocking prerequisites

1. Create a separate Neon project or an empty schema-only seed branch and auth tenant. Never branch from a production-data branch because Neon branches can inherit production records. Apply migrations to staging only; do not copy production users, profiles, chats, or feedback.
2. Create the separate Render staging service from render.beta.yaml and populate all staging and production-comparison variables. Startup fails if staging and production Neon endpoints match.
3. Replace .invalid Cloudflare preview values with actual staging Neon endpoints; route the preview backend to the staging Render service.
4. Configure Cloudflare Access or equivalent authentication before inviting testers. A hard-to-guess URL is not access control.
5. Apply db/migrations/0003_beta_feedback.sql to staging. Issue a staging-only JWT with role anon; verify INSERT succeeds while SELECT, UPDATE, and DELETE fail.
6. Configure staging-only AI provider credentials and spend limits. Do not copy production secrets.
7. Execute BETA_TEST_PLAN.md and attach sanitized evidence. Independent chemistry review is mandatory.
8. Assign named owners for incident response, feedback triage, scientific review, deployment, and rollback.

## Release gates

Public launch remains blocked until all exit criteria in BETA_TEST_PLAN.md pass: zero open S0/S1 defects; no production data exposure or writes; independently verified calculation golden cases; no unresolved material scientific discrepancy; file/export integrity; successful mobile journeys; feedback persistence/RLS verified; and seven consecutive days meeting agreed API reliability thresholds.

A successful build or PR CI run is not a substitute for live staging, security, scientific, or usability validation.

## Decision

**Do not recommend public launch.** Proceed only with staging setup and an invited cohort after isolation checks, feedback RLS, access control, and incident ownership are verified. Pause immediately for production data crossover, critical security issues, data-integrity failures, or material scientific errors.
