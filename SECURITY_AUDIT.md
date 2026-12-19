# Hashee Lab — Security Audit (Phase 1)

**Assessment date:** 2026-12-19  
**Repository:** `iamthenobel/Hashee-Lab`  
**Branch reviewed:** `security/phase-1-hardening`  
**Scope:** Vite/React client, Express API, document extraction, AI provider adapters, Cloudflare Worker, Neon schema migrations and CI configuration.

## Executive summary

No confirmed critical vulnerability was identified during this source-level review. The original implementation exposed expensive AI operations without an application authentication gate and used process-local rate-limit counters. This created material abuse and cost-exhaustion risk, especially when the backend runs multiple instances. Server-side Ed25519 Neon JWT verification is now enforced on cost-bearing AI routes, and the client attaches its short-lived Neon access token. Request-origin checks, strict JSON parsing, request schema allowlists, document signature checks, bounded HTTP timeouts and edge security headers have also been added.

The application is **not yet security-certified or cleared for an unrestricted public launch**. The distributed limiter requires Upstash Redis configuration, Cloudflare WAF/bot rules have not been deployed through the Cloudflare dashboard, and runtime adversarial testing has not been performed. Server-side Neon JWT verification is implemented, but its live JWKS/token integration must be validated in staging.

## Architecture and trust boundaries

- **Browser:** Vite-built React SPA. Neon Auth session management is performed by the Neon Auth client. The browser receives only public Neon Auth and Data API endpoint URLs.
- **Edge:** Cloudflare Worker serves static assets, injects public runtime configuration and proxies `/api/*` to Render.
- **API:** Express on Render handles chemistry operations, PubChem proxying, AI chat/reaction/spectroscopy/document/image operations and document extraction.
- **Database:** Neon PostgreSQL; browser data access uses the Neon Data API and authenticated JWTs. User-owned profile, settings, conversation and message tables use PostgreSQL RLS.
- **External services:** PubChem and configured AI providers. Provider base URLs are deployment environment configuration, not user-supplied request URLs.
- **CI:** GitHub Actions installs locked dependencies, type-checks, tests and builds.

## Findings

Severity reflects the observed source/configuration risk and not a completed exploit demonstration.

| ID | Severity | Finding | Status |
|---|---|---|---|
| HL-01 | High | AI and document-generation endpoints originally lacked server-side Neon JWT authentication/authorization. | Implemented in code; live JWKS/token integration test pending |
| HL-02 | High | Rate limiting is distributed only when Upstash Redis REST URL/token are configured. Without them, the compatibility fallback remains process-local and can be bypassed across instances. | Code added; deployment configuration pending |
| HL-03 | Medium | Origin checks reduce browser-based cross-site request abuse but are not authentication; direct server-to-server calls can omit or forge Origin. | Mitigated, not closed |
| HL-04 | Medium | Cloudflare Worker previously lacked a frontend CSP and complete security headers. | Fixed in Worker source; deployment verification pending |
| HL-05 | Medium | Document parsers process untrusted PDF/DOCX content in the API process. Signature, name and archive-bound checks are improved, but no malware scanning, CDR or isolated parser worker exists. | Partially mitigated |
| HL-06 | Medium | Upstream URL configuration (`PUBCHEM_BASE_URL` and AI provider base URLs) is trusted deployment configuration. A compromised/misconfigured environment could redirect server fetches. | Operational trust boundary; URL allowlisting remains open |
| HL-07 | Medium | Neon RLS is enabled on all four user-owned tables, but FORCE RLS is not enabled. The authenticated role has neither superuser nor BYPASSRLS. | Catalog verified; cross-user runtime test pending |
| HL-10 | Medium | Generated HTML previews and RDKit SVG output were previously inserted into the live DOM with active markup. | Mitigated: preview iframe sandbox/CSP and SVG image-context rendering added |
| HL-08 | Low | Public health response exposes cache-entry count and PubChem availability. No credentials or user data are included. | Accepted informational exposure |
| HL-09 | Low | CSP retains `'unsafe-inline'` for styles and `'wasm-unsafe-eval'` for compatibility. | Accepted compatibility trade-off; review after browser testing |

### OWASP mapping

- **A01 Broken Access Control / API1 BOLA:** Neon RLS policies restrict user-owned rows by `auth.uid() = user_id`; chat messages also require ownership of their parent conversation. The Express AI endpoints now require a verified Neon JWT and use its `sub` identity; runtime integration verification remains pending (HL-01).
- **A02 Cryptographic Failures:** No private provider key was found in the reviewed runtime configuration files. `.env` is ignored and `.env.example` contains public endpoints and empty secret placeholders. Git history and hosted secret stores were not exhaustively inspected.
- **A03 Injection:** SQL is not constructed in the Express routes reviewed; browser database access is through Neon Data API. Strict request key/type checks were added. No SQL injection exploit test was run.
- **A04 Insecure Design:** Anonymous cost-bearing AI routes and lack of a global distributed limiter are the primary design risks (HL-01/02).
- **A05 Security Misconfiguration:** Worker CSP/security headers were added. WAF/bot policy deployment remains pending.
- **A06 Vulnerable/Outdated Components:** CI now runs a production dependency audit. The audit result must be checked in the PR workflow.
- **A07 Identification and Authentication Failures:** Neon Auth is used in the client, but API-side JWT verification is not implemented for AI routes (HL-01).
- **A08 Software and Data Integrity Failures:** Uploaded file names/signatures and DOCX archive bounds are checked. Parser sandboxing and malware scanning remain absent.
- **A09 Security Logging and Monitoring Failures:** Worker observability is enabled; structured security-event alerting and abuse dashboards are not configured.
- **A10 SSRF:** External fetch destinations are currently derived from server environment configuration rather than request parameters. Explicit host allowlisting is still recommended (HL-06).

### API Security Top 10 mapping

- **API1 BOLA:** RLS policy definitions verified; runtime cross-user access test not performed.
- **API2 Broken Authentication:** API-side JWT verification is missing for AI endpoints.
- **API3 Broken Object Property Level Authorization:** Profile/settings/chat ownership is protected by RLS; strict body-key allowlists now reject unexpected fields on selected API routes.
- **API4 Unrestricted Resource Consumption:** Request size limits, route rate limits and HTTP timeouts are present; shared rate-limit storage must be configured for distributed enforcement.
- **API5 Broken Function Level Authorization:** No privileged administrative API route was identified in the inspected Express route set. AI endpoint access control is implemented but needs runtime integration testing.
- **API6 Unrestricted Access to Sensitive Business Flows:** AI/document/image generation now requires a verified Neon JWT.
- **API7 SSRF:** No user-controlled URL fetch route was identified; upstream URLs are environment-controlled.
- **API8 Security Misconfiguration:** Edge headers, CSP and origin validation added; Cloudflare WAF rules remain pending.
- **API9 Improper Inventory Management:** API routes are concentrated in `server/src/index.ts`; route inventory is documented in source review. No separate versioned public API inventory was found.
- **API10 Unsafe Consumption of APIs:** PubChem and AI provider responses are consumed server-side with timeouts; response parsing and provider fallback should continue to be treated as untrusted.

## Implemented controls in this phase

- Added Upstash Redis REST-backed atomic rate limiting (Lua `INCR` + expiry) with hashed client keys. Local fallback remains for development and for deployments not yet configured.
- Added exact-origin checks for API requests and cross-site Fetch Metadata rejection.
- Reduced JSON body-parser maximum to 11 MB and enabled strict JSON parsing.
- Added allowlisted top-level request keys and stricter nested object checks to AI/chat/reaction/spectroscopy/document routes.
- Added HTTP header, request and socket timeouts.
- Added filename, PDF/DOCX signature, ZIP central-directory and decompressed document bounds checks.
- Added Cloudflare Worker CSP, security headers, API method allowlist, request content-length guard and no-store API responses.
- Added authenticated Neon JWT enforcement to every cost-bearing AI route; the frontend sends bearer tokens for chat, extraction/generation, reaction AI and spectroscopy AI.
- Isolated generated HTML previews in a script-only sandbox with a restrictive iframe CSP; rendered RDKit-generated SVG through an image data URL rather than inline DOM markup.
- Added public API rate limits and bounded formula/reaction query lengths; restricted production PubChem to its official HTTPS hostname and disabled redirects for PubChem and AI-provider fetches.
- Added security-helper regression tests and a production dependency audit step in CI.
- Inspected live Neon catalog metadata: RLS is enabled on `user_profiles`, `user_settings`, `chat_conversations` and `chat_messages`; each has an owner-scoped policy. The `authenticated` role is not superuser and does not have BYPASSRLS.

## Tests and verification status

**Executed in this assessment:**
- GitHub Actions run `50476370592` on commit `4daebcc07ef888f20be226d6c9fecb6defade597`: production dependency audit reported no known vulnerabilities; TypeScript type-check passed; all 16 test files and 86 tests passed; Vite production build passed.
- The passing suite includes `server/src/security.test.ts`, `server/src/neon-auth.test.ts` and malicious document filename/signature regressions.
- Read-only Neon catalog query for RLS flags, policy predicates and role attributes.
- Static source inspection of the repository tree, Express routes, upload extraction code, Worker and CI configuration.

**Not performed:**
- No live penetration test, fuzzing campaign, DAST scan, authenticated cross-user database test, session-tampering test, malicious-file execution test, request-smuggling test or production load test.
- No GitHub secret-scanning/history review, Render environment audit or Cloudflare dashboard/WAF configuration verification.
- No claim is made that the application has passed penetration testing.

## Required deployment actions

1. Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as Render secrets before scaling or treating rate limits as distributed.
2. Set `TRUST_PROXY=true` only when the Express service is behind the expected trusted Render proxy; verify observed client IPs in logs.
3. Configure exact `ALLOWED_ORIGINS` values for production and any active preview domains.
4. Add Cloudflare WAF custom rules and rate limiting for `/api/*`; recommended expressions and actions are in `SECURITY_REMEDIATION.md`.
5. Implement and test server-side Neon JWT verification before making AI endpoints available to anonymous traffic at scale.
6. Re-run CI after any further code changes and resolve all audit/type/test/build failures before merging.
7. Verify deployed Worker CSP and run authorized staging DAST and cross-user RLS tests.

