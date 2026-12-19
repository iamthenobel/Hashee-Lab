# Hashee Lab — Security Remediation Plan (Phase 1)

## Completed in the security branch

CI run `50476370592` on commit `4daebcc07ef888f20be226d6c9fecb6defade597` passed: production dependency audit (no known vulnerabilities), TypeScript type-check, all 16 test files / 86 tests, and Vite production build. This verifies the tested code state; the final audit-document update does not change application code.

| Area | Change | Verification |
|---|---|---|
| API authentication | Added server-side Ed25519 Neon JWT verification using the Neon Auth JWKS, checking issuer, expiry, not-before, subject UUID and authenticated role. Frontend AI API calls now attach the short-lived bearer token. | Cryptographic unit tests passed in CI; live Neon issuer/JWKS integration test pending. |
| API request origins | Added exact allowlist checks and cross-site Fetch Metadata rejection. | Regression tests passed in CI. |
| Request parsing | JSON parser now uses strict mode and an 11 MB limit. | Source reviewed. |
| Schema validation | Rejects unknown keys and malformed nested objects on AI/chat/reaction/spectroscopy/document endpoints. | Regression coverage for common schema helpers added. |
| Rate limiting | Added atomic Upstash Redis REST limiter with hashed client keys, retry-after response and fail-closed behavior when a configured store is unavailable in production. | Code reviewed; live Redis configuration and multi-instance test pending. |
| HTTP timeouts | Added header, request, socket and keep-alive timeout limits. | Source reviewed. |
| Upload handling | Rejects unsafe names, mismatched PDF/DOCX signatures and malformed/out-of-bounds DOCX archive entries; retains existing file-size and extraction-output caps. | Existing extraction tests and new malicious-name/signature checks passed in CI. |
| Edge headers | Worker now applies CSP, HSTS, frame/content-type/referrer/resource policies and disables legacy XSS filter. | Source reviewed; deployed response verification pending. |
| XSS containment | Generated HTML preview now runs in a sandboxed iframe with a restrictive CSP; RDKit SVG output is rendered as an image data URL instead of active inline SVG markup. | Source reviewed; browser regression test pending. |
| Upstream fetches | Production PubChem is restricted to its official HTTPS hostname; PubChem and AI-provider fetches reject redirects. | Source reviewed; DNS-level provider allowlisting remains open. |
| Public API resource controls | Added shared/fallback rate limits to public lookups and chemistry calculation routes; bounded formula and reaction query lengths. | Source reviewed; multi-instance test pending. |
| Edge API guard | Worker restricts methods, rejects declared bodies over 11 MB and disables API caching. | Source reviewed. |
| CI | Added production dependency audit and dummy test-only Neon endpoints. | Workflow result pending. |
| Database | Verified RLS and owner-scoped policies on all four user-owned tables; authenticated role has no BYPASSRLS. | Read-only live catalog query completed. |

## Required environment configuration

The live Neon Auth configuration reports base URL `https://ep-young-block-bf7rc35d.neonauth.c-5.us-west-2.aws.neon.tech/neondb/auth` and JWKS URL `https://ep-young-block-bf7rc35d.neonauth.c-5.us-west-2.aws.neon.tech/neondb/auth/.well-known/jwks.json`, matching the verifier's default derivation. The exact issuer claim must still be confirmed with a real staging access token.

Set these values in Render's environment settings, not in Git:

- `UPSTASH_REDIS_REST_URL`: HTTPS REST endpoint for a dedicated Upstash Redis database.
- `UPSTASH_REDIS_REST_TOKEN`: write-capable token scoped to that database.
- `ALLOWED_ORIGINS`: comma-separated exact production origins. Include only domains that actually serve the SPA.
- `TRUST_PROXY=true`: only after confirming the Render reverse-proxy topology and client-IP behavior.

The code uses Upstash atomically when both Redis values are present. If they are absent, the fallback is process-local and **must not be treated as distributed protection**. If configured Redis becomes unavailable in production, rate-limited routes fail closed with HTTP 503.

## Cloudflare WAF-compatible rules to configure

These rules are deployment actions, not changes that can be activated from repository code alone. In Cloudflare Dashboard → Security → WAF → Custom rules, apply and test in Log mode before blocking:

1. **Block unexpected methods on API:** expression `(http.request.uri.path starts_with "/api/" and not http.request.method in {"GET" "HEAD" "POST"})`; action **Block**.
2. **Challenge obvious automation on costly routes:** expression `(http.request.uri.path in {"/api/chat" "/api/chat/title" "/api/reactions/analyze" "/api/spectroscopy/analyze" "/api/chat/generate-image" "/api/chat/generate-document"} and cf.client.bot)`; review verified bots before applying a challenge/block action. Do not blanket-block verified search crawlers on the public site.
3. **Rate-limit expensive endpoints:** create separate rate-limit rules for `/api/chat*`, `/api/reactions/analyze`, `/api/spectroscopy/analyze` and generation endpoints. Start conservatively (e.g. 20 requests per IP per 60 seconds for chat and 8 per IP per 60 seconds for spectroscopy); tune against real usage and authenticated user behavior.
4. **Protect upload endpoint:** rate-limit `/api/chat/documents/extract` and block request bodies above the application's 11 MB limit at the edge where supported.
5. Enable Cloudflare managed WAF rules and bot protections appropriate to the zone plan; review false positives before enforcing.

Cloudflare plan availability and rule syntax should be confirmed in the account UI before activation.

## Open high-priority work

### 1. Validate Neon JWT deployment configuration

The server-side Ed25519 verifier is implemented and all expensive AI routes require it. The default JWKS URL is derived as `{NEON_AUTH_BASE_URL}/.well-known/jwks.json`; configure `NEON_AUTH_JWKS_URL` and `NEON_AUTH_ISSUER` explicitly if the active Neon Auth branch uses a different value. Verify issuer and JWKS metadata against the active branch, then test sign-in, token refresh, expiry and key rotation in staging. The verifier fails closed with HTTP 503 if signing keys cannot be loaded.

### 2. Verify RLS with two real test identities

Using two dedicated non-production accounts, create a conversation and profile for user A, then attempt read/update/delete as user B through the Neon Data API. All cross-user operations must return no rows or permission denial. Also test anonymous role access. Do not use production user records for this test.

### 3. Add SSRF destination allowlisting

Validate configured PubChem and AI provider base URLs at startup: require HTTPS in production, reject credentials, localhost, loopback, link-local, RFC1918 and private IPv6 destinations, and allowlist provider hostnames. Keep redirects disabled or revalidate every redirect target. Do not accept arbitrary fetch URLs from user requests.

### 4. Isolate document parsing

Move PDF/DOCX extraction to a constrained worker/container with memory/CPU limits, no network access, read-only filesystem and a hard execution deadline. Consider malware scanning/CDR for uploaded office documents. Continue treating extracted text as untrusted prompt input.

### 5. Security operations

- Enable GitHub secret scanning and push protection; review historical commits and rotate any exposed credentials.
- Keep Render, Neon, Cloudflare and Upstash credentials in their respective secret stores.
- Alert on 401/403/429/5xx spikes, provider spend, Redis failures and abnormal upload volume.
- Retain logs without storing access tokens, passwords, raw uploads or full AI prompts.
- Run dependency audit, SAST and DAST on every release and stage.

## Safe validation checklist

Run only against an authorized staging deployment:

- [ ] Missing/invalid bearer token rejected after API authentication is implemented.
- [ ] Expired and wrong-issuer/wrong-audience JWT rejected.
- [ ] User B cannot read or mutate user A's profile/settings/conversations/messages.
- [ ] Unknown JSON keys and malformed nested objects return 400.
- [ ] Untrusted Origin and cross-site POST are rejected.
- [ ] Rate limit persists across two backend instances when Upstash is configured.
- [ ] Redis outage fails closed when Redis is configured.
- [ ] Invalid PDF/DOCX signatures, path-like filenames, malformed ZIP entries and oversized uploads are rejected.
- [ ] Oversized request body returns 413; unsupported methods return 405.
- [ ] Slow headers/body and long-running requests are bounded by configured timeouts.
- [ ] Public and authenticated chemistry workflows still work after the CSP is deployed.

