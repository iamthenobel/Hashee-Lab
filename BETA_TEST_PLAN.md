# Controlled Beta Test Plan — Hashee Lab

## Objective and scope

Validate core workflows, scientific correctness, privacy, staging isolation, reliability, accessibility, and recovery before public launch. Beta is invite-only and runs on a separately configured staging stack.

**Isolation requirement:** beta frontend → Cloudflare preview → staging Render service → staging Neon branch/auth tenant. Do not copy production users, profiles, chat history, secrets, or records into staging. Use synthetic accounts and synthetic chemistry inputs only.

## Cohort and cadence

Begin with 5–10 invited testers, then expand to 20–30 only after the first cohort has no unresolved S0/S1 issues. Include chemistry learners, educators, and technically experienced testers. Run a one-week first cohort with daily triage and a regression pass after each candidate fix.

## Staging setup checklist

1. Create a separate Neon project, or an empty schema-only seed branch with no production records, and a separate Neon Auth tenant. **Never create the beta branch from a production-data branch:** Neon branches can inherit production data. Do not copy production user rows, profiles, chats, or files.
2. Apply migrations 0001, 0002, and 0003_beta_feedback.sql to staging only. Verify anonymous feedback access is INSERT-only.
3. Create the separate Render service from render.beta.yaml. Set BETA_ENVIRONMENT=staging, BETA_FEEDBACK_ENABLED=true, staging Neon endpoints, production endpoint comparison guards, staging feedback API URL, and staging-only bearer token.
4. Configure separate AI provider credentials and quotas. Do not copy production secrets.
5. Replace the .invalid placeholders in wrangler.jsonc preview variables with the real staging Neon Auth and Data API endpoints. Preview backend must point to the staging Render service.
6. Put Cloudflare Access or an equivalent identity gate in front of the beta URL before inviting testers. A non-obvious URL is not access control.
7. Verify /api/health and /api/beta/status. Submit a test report and verify it appears only in staging Neon.
8. Confirm production URLs, secrets, user records, and service settings have not been modified.
9. Create synthetic test accounts. Do not import production data.

### Required staging environment variables

BETA_ENVIRONMENT=staging; BETA_FEEDBACK_ENABLED=true; VITE_NEON_AUTH_URL and VITE_NEON_DATA_API_URL for staging; BETA_PRODUCTION_NEON_AUTH_URL and BETA_PRODUCTION_NEON_DATA_API_URL as endpoint comparison guards; BETA_FEEDBACK_DATA_API_URL equal to the staging Data API base URL; BETA_FEEDBACK_BEARER_TOKEN is a staging-only JWT with role anon and INSERT-only access to beta_feedback. The bearer token stays on Render and must never be exposed to the browser. The server refuses to start if required staging settings are missing or production/staging Neon endpoints match.

## Test scenarios and evidence

For every test record build/commit, environment, browser/device, tester alias, preconditions, steps, expected and actual result, evidence reference, severity, and retest result. Do not place credentials, personal data, private chat content, or full records in evidence.

| ID | Scenario | Test procedure | Pass condition |
|---|---|---|---|
| ONB-01 | New-user onboarding | Sign up with synthetic identity; complete onboarding; refresh | Profile is created in staging only; validation and persistence work |
| AUTH-01 | Authentication | Sign up, sign in, sign out, expired session, OAuth if configured | Correct state transitions; no cross-environment redirect or session leakage |
| DISC-01 | Tool discovery | Navigate calculators, reactions, spectroscopy, AI, and Learning Centre | Navigation and labels work; no dead ends; mobile menu usable |
| CALC-01 | Formula and molar mass | H2O, Ca(OH)2, hydrate, malformed formula, boundary input | Correct parsing, units, precision, errors; independent reference agrees |
| CALC-02 | Reaction balancing | H2 + O2; ionic/redox cases supported by UI; invalid equation | Atom and charge conservation; unsupported claims avoided |
| CALC-03 | Analytical/thermo/kinetics | Representative concentration, dilution, rate-law, thermodynamic cases | Independent recomputation agrees; units, assumptions, significant figures, and signs are correct |
| AI-01 | AI interactions | Bounded chemistry question, ambiguous question, unsupported request, provider outage | Limits and uncertainty stated; no invented citations or experimental conclusions; graceful failure |
| FILE-01 | File uploads | Valid PDF/DOCX/image; oversized, corrupt, wrong MIME, empty, multiple files | Type/size validation; no execution; clear errors; no unintended persistence |
| EXPORT-01 | Document exports | Generate supported format, download, reopen and inspect | File opens; content matches; encoding/math readable; no unintended data |
| MOB-01 | Mobile usability | iOS/Android viewport, keyboard, orientation, long results, menus | Core controls usable; focus visible; no clipping or horizontal overflow |
| ERR-01 | Error recovery | Offline, 429/5xx, timeout, refresh mid-operation, invalid session | Clear recovery path; retry does not duplicate writes or lose unrelated work |
| PRIV-01 | Data isolation | Create staging records; inspect staging and production | No production data visible or modified; all beta writes remain staging-only |
| FB-01 | Feedback intake | Submit each category; invalid body; sixth submission within 30 minutes; disabled environment | Valid report persisted; schema/rate limit work; no anonymous read endpoint |
| SCI-01 | Scientific concern | Independently reproduce calculation and compare trusted reference | Any discrepancy blocks affected tool until reviewed and corrected |

## Scientific verification protocol

Use independently calculated golden cases, dimensional analysis, conservation laws, authoritative constants, and a second reviewer for high-impact outputs. Capture input, expected output, actual output, units, assumptions, precision, software version, and reference. A plausible answer is not proof of correctness. Test edge cases, unit conversions, malformed input, numerical stability, and unsupported conditions. AI output is not a scientific oracle.

## Severity and triage

- **S0 Critical:** data exposure/corruption, authentication bypass, production write from staging, arbitrary code execution, materially dangerous scientific output, systemic compromise. Stop beta immediately.
- **S1 High:** core workflow unavailable, reproducible major scientific error, account/session failure, broad upload/export loss, privacy/security weakness. Block cohort expansion and release.
- **S2 Medium:** partial feature failure with safe workaround, non-critical inconsistency, substantial usability issue. Assign owner and target sprint.
- **S3 Low:** cosmetic issue, copy, minor friction. Backlog unless frequent.

A suspected scientific calculation concern is initially S1 until independently assessed. Team sets final severity.

## Feedback workflow

New → Triaged → In progress → Blocked → Resolved → Retested → Closed. Duplicate and Won't fix are terminal outcomes with rationale. Each report gets category, severity, owner, reproducibility, affected build, target fix, resolution note, and retest evidence. The application rate limiter is in-memory and per backend process; it resets on restart and is not a distributed abuse-control boundary. Configure a Cloudflare edge rate-limit rule before invitations, especially if staging runs multiple instances. Group related reports under one root-cause issue.

Maintainers use the staging Neon SQL Editor with administrative credentials. Anonymous beta users can INSERT reports but cannot read or update them.

```sql
-- Triage queue and recurrence overview
SELECT category, severity, status, count(*) AS reports
FROM public.beta_feedback
GROUP BY category, severity, status
ORDER BY severity, category, status;

-- Review newest untriaged reports
SELECT id, category, severity, summary, description, steps, expected, actual, route, app_version, created_at
FROM public.beta_feedback
WHERE status = 'new'
ORDER BY created_at ASC;

-- Assign and triage (replace example UUID and owner)
UPDATE public.beta_feedback
SET severity = 'high', status = 'triaged', assigned_to = 'qa-owner', updated_at = now()
WHERE id = '00000000-0000-0000-0000-000000000000';

-- Record resolution after a fix is verified
UPDATE public.beta_feedback
SET status = 'resolved', resolution_notes = 'Fix merged in build; ready for independent retest.',
    resolved_at = now(), updated_at = now()
WHERE id = '00000000-0000-0000-0000-000000000000';

-- After the independent regression test passes, mark retested and close.
UPDATE public.beta_feedback
SET status = 'retested', updated_at = now()
WHERE id = '00000000-0000-0000-0000-000000000000';
UPDATE public.beta_feedback
SET status = 'closed', updated_at = now()
WHERE id = '00000000-0000-0000-0000-000000000000';
```

Use a separate issue tracker for engineering work and keep resolution notes concise. Do not export raw reports to public issues. Daily during beta, review S0/S1 immediately and triage the remainder. Weekly, report counts by category/severity/status, recurrence, time-to-triage, time-to-resolution, reopen rate, and affected journeys.

## Exit criteria

- Zero open S0 and S1 findings; 100% of S0/S1 fixes independently retested.
- 100% pass for authentication, isolation, calculation golden cases, file validation, and export integrity.
- At least 95% pass across the agreed regression suite; all remaining failures triaged and risk acceptance documented.
- Zero staging-to-production writes or production data exposure.
- Zero unresolved material scientific discrepancies; reviewed golden cases for each supported core calculator.
- Feedback persistence, rate limiting, INSERT-only RLS, and maintainer triage verified.
- No high-severity accessibility/mobile blockers; core journeys tested on at least one iOS and one Android device/browser.
- API error rate below 1% over a rolling seven-day beta window, no unexplained 5xx cluster, and p95 below 2 seconds for non-AI endpoints under agreed test load. Track AI latency separately.
- Backup/restore or staging reset procedure tested; rollback owner and runbook confirmed.
- Beta notice, privacy notice, incident contact, and retention schedule approved.

Passing these criteria permits release-candidate review, not automatic public launch. Product, security, and scientific owners must approve.

## Stop conditions

Immediately pause invitations and suspend the affected workflow for any S0; confirmed production data access from staging; reproducible materially wrong scientific calculation; suspected credential exposure; or prohibited personal/confidential data in feedback. Preserve minimal diagnostic evidence, rotate affected credentials, notify incident owner, and resume only after remediation and retest.
