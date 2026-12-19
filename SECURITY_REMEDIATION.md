# Security remediation and deployment gates

## Implemented in this branch

- Cloudflare Worker uses a Durable Object for serialized, distributed per-client API counters: 120 general API requests/minute, 8 AI/spectroscopy requests/minute, and 5 beta feedback submissions/30 minutes.
- Backend supports a constant-time shared-secret origin gate. The beta Render blueprint enables it and declares the secret as an unsynced environment variable.
- JSON decompression is disabled and the JSON request cap is 9 MB.
- Chat, title, reaction and spectroscopy request objects reject unexpected keys and enforce stricter field bounds.
- Document extraction validates filenames, MIME types and file signatures, and rejects unsafe ZIP metadata and expansion patterns.
- Analytics payloads are independently capped after parsing.
- Cloudflare static responses receive a CSP. HTML preview uses a sandboxed opaque origin and a restrictive srcdoc CSP that blocks network connections and form submission.
- Migration 0004 forces RLS on user-owned tables and removes anonymous grants.
- CI adds CodeQL, Gitleaks and Dependabot configuration.

## Required deployment actions

1. Deploy the Worker with the Durable Object binding and migration in wrangler.jsonc.
2. Generate a high-entropy shared secret. Set EDGE_PROXY_SHARED_SECRET as a Cloudflare Worker secret and as a Render backend secret. Set REQUIRE_EDGE_PROXY_AUTH=true on Render. Never put the secret in source control.
3. Confirm the Cloudflare Worker is the only intended public backend route. Restrict Render origin ingress where supported.
4. Apply db/migrations/0004_force_user_rls.sql to the intended Neon project. Verify policies, grants and role membership with the SQL below.
5. Configure Cloudflare managed WAF rules, bot controls and rate-limit rules described in CLOUDFLARE_SECURITY.md.
6. Run the full CI workflow and review CodeQL/Gitleaks results. Resolve all High/Critical findings.
7. Perform authenticated two-user RLS tests and controlled API abuse tests in isolated staging before production rollout.

## Neon RLS verification SQL

    SELECT n.nspname, c.relname, c.relrowsecurity, c.relforcerowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname IN ('user_profiles','user_settings','chat_conversations','chat_messages')
    ORDER BY c.relname;

    SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('user_profiles','user_settings','chat_conversations','chat_messages')
    ORDER BY tablename, policyname;

    SELECT grantee, table_name, privilege_type
    FROM information_schema.role_table_grants
    WHERE table_schema = 'public'
      AND table_name IN ('user_profiles','user_settings','chat_conversations','chat_messages')
    ORDER BY table_name, grantee, privilege_type;

## Remaining risks

- High: server-side AI routes have no validated Neon identity/session. Edge limits are IP/bucket based, not user entitlement based. Add JWT/JWKS verification before exposing costly AI operations to untrusted public traffic.
- High until configured: direct Render-origin access bypasses Worker limits unless the shared-secret gate is enabled and the same secret is configured on both services. Staging blueprint declares the gate; production service configuration is external.
- High until live verification: migration 0004 has not been applied and RLS has not been tested with two real user sessions.
- Medium: Worker limits key on source IP. NAT users share quotas and botnets can distribute traffic. Add Cloudflare bot/WAF controls and account-based quotas after authentication.
- Medium: AI request concurrency and provider spend caps are not centrally enforced. Configure provider budgets and operational alerts.
- Medium: PDF.js and ZIP extraction are bounded but not isolated in a separate process/container. Consider a sandboxed extraction worker for high-risk public uploads.
- Medium: PUBCHEM_BASE_URL and AI provider base URLs are trusted deployment configuration. Restrict them to expected HTTPS hosts in deployment policy.
- Medium: CSP retains inline styles and wasm-unsafe-eval for compatibility. A nonce/hash-based CSP rollout has not been performed.
- Low: telemetry is process-memory-only; centralized security alerting and retention are not configured.

## Automated verification

- CI run 50511283492: passed dependency advisory audit, TypeScript type-check, 17 test files / 98 tests, production build, SEO validation and Cloudflare Wrangler dry-run.
- Security run 50511283166: CodeQL analysis passed; Gitleaks secret scan passed.
- PR head tested: 71ff1382c35a1ea313f87d17a4fef951a71ce01a.

## Penetration-testing status

Not performed. This branch contains source-review-driven code fixes and regression tests. It does not establish that authentication bypass, privilege escalation, cross-user access, session manipulation or live rate-limit bypass is impossible.