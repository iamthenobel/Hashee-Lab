# Security audit — Hashee Lab

Assessment date: 2026-12-19
Reviewed baseline: main at the Phase 8 merge commit.
Scope: repository tree and targeted review of Express routes, AI provider integrations, document extraction/generation, Neon migrations/client access, Cloudflare Worker, Render staging blueprint, Dockerfile, package configuration and CI. This is a source/configuration audit, not a certification or live penetration test.

## Architecture and trust boundaries

- React/Vite SPA hosts chemistry calculators, molecular visualization, AI chat and document workflows.
- Express/Node backend serves API routes, queries PubChem, calls configured AI providers, extracts uploaded documents and generates exports.
- Cloudflare Worker serves static assets and proxies /api traffic to Render.
- Neon Auth supplies browser credentials; the browser calls Neon Data API directly with user JWTs. PostgreSQL migrations define row-level policies for profiles, settings and chat tables.
- Render hosts the backend; Cloudflare hosts the edge Worker. Beta staging is defined separately from production.

## Findings

No Critical finding was confirmed in the reviewed source/configuration. This is not evidence that no Critical issue exists; live penetration testing and full production configuration review remain outstanding.

| ID | Severity | Finding | Remediation status |
|---|---|---|---|
| SEC-01 | High | Cost-bearing AI endpoints had no server-side user authentication and relied on per-process in-memory rate limits. Limits could be multiplied across instances. | Cloudflare Durable Object distributed limits added. User identity/entitlement validation remains unresolved. |
| SEC-02 | High | Public Render origin could be called directly, bypassing Cloudflare edge limits and WAF. | Constant-time shared-secret origin gate added; staging blueprint enables it. Production must be configured separately. |
| SEC-03 | High | RLS was enabled on user-owned tables but not forced for table owners. Live role/policy state was not verified. | Migration 0004 forces RLS and revokes anonymous grants. Must be applied and verified in Neon. |
| SEC-04 | Medium | Express accepted compressed JSON and had a 12 MB global body limit. | Compression disabled; global JSON cap reduced to 9 MB while preserving existing file payload allowances. |
| SEC-05 | Medium | DOCX ZIP extraction did not fully bound central-directory metadata, compressed data offsets and expansion ratios. | ZIP directory, entry count, encryption, method, size, ratio and data-bound checks added. |
| SEC-06 | Medium | Upload extraction accepted filename/MIME mismatches and did not consistently check PDF/DOCX signatures. | Filename, extension/MIME and magic-byte checks added. |
| SEC-07 | Medium | Cloudflare-served static pages did not receive the backend CSP. Generated HTML preview allowed form submission. | CSP added at Worker edge; preview iframe sandbox no longer permits forms. |
| SEC-08 | Low | Analytics body-size enforcement relied on Content-Length, which can be absent. | Parsed analytics payload is independently capped at 2 KB. |
| SEC-09 | Low | AI chat provider exceptions could be returned verbatim to API callers. | Generic response and bounded structured error logging added for chat route. |

## OWASP Top 10 mapping

- A01 Broken Access Control: user-owned Neon tables have ownership policies and a composite conversation/user foreign key. Migration 0004 forces RLS. AI endpoints remain publicly callable without validated user identity.
- A02 Cryptographic Failures: HTTPS/HSTS and staging endpoint TLS checks are present. Secret rotation and live TLS configuration were not verified.
- A03 Injection: database access uses Neon Data API with fixed table names and encoded conversation IDs; no dynamic SQL execution was found in the inspected API path. React renders ordinary AI content as text and KaTeX uses trust=false. HTML preview is sandboxed but can still execute scripts; it must remain treated as untrusted.
- A04 Insecure Design: distributed edge rate limits and bounded payload parsing were added. Per-account quotas and AI entitlement checks remain absent.
- A05 Security Misconfiguration: Worker CSP and backend origin gate were added. The API does not install permissive CORS middleware; browser API access is same-origin. Production deployment settings still require operator changes.
- A06 Vulnerable and Outdated Components: production dependency audit already runs in CI; CodeQL, Gitleaks and Dependabot configuration are added. Results are pending workflow execution.
- A07 Identification and Authentication Failures: Neon JWTs are used for direct database access, but server-side AI routes do not validate Neon sessions. This remains High.
- A08 Software and Data Integrity Failures: upload validation and extraction bounds were strengthened; CI scanners and regression tests were added.
- A09 Security Logging and Monitoring Failures: request logs omit query strings and payloads. Centralized security alerting and retention are not configured.
- A10 SSRF: inspected routes fetch PubChem and configured AI provider endpoints; no arbitrary user-supplied URL fetch endpoint was found. Provider base URLs are trusted deployment configuration and must be restricted operationally.

## OWASP API Security Top 10 mapping

- API1 BOLA: user data authorization is delegated to Neon RLS; two-user live verification is pending.
- API2 Broken Authentication: AI routes lack server-side user authentication; unresolved High finding.
- API3 Broken Object Property Level Authorization: SQL policies and grants need live verification after migration 0004.
- API4 Unrestricted Resource Consumption: distributed Worker limits, body caps, extraction limits and upstream timeouts are present; account-level spend quotas are absent.
- API5 Broken Function Level Authorization: analytics summary uses a constant-time bearer-token comparison; beta feedback is intentionally anonymous and staging-only.
- API6 Sensitive Business Flows: beta feedback and AI endpoints are rate-limited at the Worker; bot/WAF controls require dashboard configuration.
- API7 SSRF: no arbitrary user-controlled fetch target was identified in inspected routes.
- API8 Security Misconfiguration: edge CSP and optional origin authentication added; deployment configuration must be completed.
- API9 Improper Inventory Management: routes are enumerated in server source; no separate API inventory or schema registry exists.
- API10 Unsafe Consumption of APIs: upstream calls have timeouts; provider responses are parsed and document extraction is bounded.

## Additional protocol and browser controls

- CSRF: inspected backend endpoints do not rely on browser cookies for authentication; Neon Data API requests use bearer JWTs. No permissive CORS headers are emitted. Public staging feedback and analytics endpoints are still abuse-sensitive and are rate-limited. No live cross-origin CSRF test was run.
- Request smuggling: the Worker proxies through the Fetch Request/Response APIs rather than forwarding raw HTTP streams, and Node/Express parses the origin request. JSON compression is rejected. No crafted Content-Length/Transfer-Encoding request-smuggling test was run.
- XSS: React renders normal content as text; KaTeX is configured with trust=false. The HTML preview iframe has a sandbox and restrictive srcdoc CSP (no network connections or forms). Script execution is retained for preview functionality but runs in an opaque sandboxed origin.

## Secret exposure review

No private API key or database password was identified in the tracked configuration files inspected. .env.example contains public Neon endpoint identifiers and blank secret placeholders. This does not establish that repository history, forks, CI logs or GitHub Actions secrets are clean. Run Gitleaks and rotate any credential it reports.

## Verification limitations

No live unauthorized-access, cross-user, privilege-escalation, session-tampering or rate-limit-bypass test was run against a deployed environment. No Neon catalog was queried. No Cloudflare or Render secret was read or changed. No production request was sent. CI scan results are pending the security branch workflow.