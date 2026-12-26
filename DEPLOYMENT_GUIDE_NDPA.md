# Hashee Lab — compliance release and deployment guide

**Target:** Cloudflare Worker hashee-lab, Render API hashee-lab.onrender.com, Neon production branch.  
**Current state:** PR #80 is open. No frontend Worker release or production migration 0006 has been performed.

## Release blockers

1. Supply and verify the legal operator's full legal name, physical/service address, privacy email and copyright-notice contact.
2. Decide whether registration is restricted to adults or whether a compliant child-consent process will be implemented. The current UI accepts ages 13+.
3. Complete Nigerian counsel/DPO review of Privacy Policy, Terms, Copyright Policy, child-data process, lawful bases, retention and international transfers.
4. Confirm the actual AI provider selected in production and obtain/verify the required DPAs and transfer safeguards.
5. Review latest PR #80 CI/Security results and merge only when all checks pass.

## Release order

1. Review and merge PR #80 after the release blockers are resolved.
2. Apply db/migrations/0006_privacy_operations.sql to the Neon production branch using a controlled transaction. It is additive and includes:
   - RLS-protected privacy_requests and privacy_consent_events;
   - forced RLS on user_profiles, user_settings, chat_conversations and chat_messages;
   - admin-only privacy request directory/update RPCs.
3. Verify production permissions:
   - RLS enabled and forced on all user-owned tables;
   - authenticated can access only own rows;
   - anonymous has no SELECT/INSERT;
   - admin RPCs executable by authenticated but reject non-admin users.
4. Build and deploy the frontend Worker from the merged main branch:
   - pnpm install --frozen-lockfile
   - pnpm typecheck
   - pnpm test
   - pnpm build
   - pnpm exec wrangler deploy
5. No Render backend release is required by this PR because server code is unchanged. Keep existing Render secrets server-side.
6. Verify runtime-config.js returns only public Neon Auth/Data API URLs. Never add Neon admin keys, database passwords or AI provider keys to VITE_* variables or wrangler vars.
7. Run post-deployment checks in a real browser and inspect Cloudflare Worker logs and Render logs. Verify security headers and analytics consent network behaviour.
8. If a migration or frontend deployment fails, stop rollout and use the existing rollback procedure. Do not drop tables or delete user data to recover.

## Production configuration already changed

Neon Managed Better Auth on the production branch now requires email verification, sends OTPs on sign-up/sign-in, and revokes all sessions after password reset. Existing production users were verified at the time of change (4 total, 0 unverified). Re-read the configuration before release.

FORCE RLS was also enabled directly on the four existing production user-owned tables after verifying ownership policies and grants. Migration 0006 repeats this configuration idempotently.

## Post-deployment verification

- [ ] Registration sends an email OTP and does not create an authenticated session before verification.
- [ ] Verification OTP succeeds and creates a valid session.
- [ ] Login rejects unverified accounts without disclosing account existence.
- [ ] Password reset OTP works, is rate-limited/expiring, and revokes all sessions.
- [ ] Account A cannot access account B's profile, settings, chats, requests or consent events.
- [ ] Anonymous role cannot read/write personal tables or call admin RPCs.
- [ ] User can export their data.
- [ ] User can submit a privacy request; admin queue is restricted to the verified allowlisted account.
- [ ] Consent dialog offers accept/reject/manage; no analytics event is transmitted before opt-in or after withdrawal.
- [ ] All legal routes and footer links work at mobile/tablet/desktop widths.
- [ ] CSP, HSTS, X-Content-Type-Options, Referrer-Policy and Permissions-Policy are present.
- [ ] No secrets, prompts or file contents appear in application logs.
- [ ] Existing chemistry tools and AI workflows continue to work.

## Rollback considerations

- The privacy migration is additive. Do not drop privacy tables or policies during rollback; preserve submitted requests and consent evidence.
- If frontend deployment is rolled back, new tables and functions may remain safely unused.
- Keep the production email-verification configuration unless a controlled incident response determines that rollback is necessary. Reverting it can allow unverified accounts to obtain sessions.


## Additional infrastructure blocker discovered during implementation

Render currently has REQUIRE_EDGE_PROXY_AUTH=false. A matching EDGE_PROXY_SHARED_SECRET was not provisioned on the Cloudflare Worker, so the backend remains directly reachable and its Cloudflare edge rate limits can be bypassed by direct requests. Do not set REQUIRE_EDGE_PROXY_AUTH=true until the same strong random secret has been securely set in both Render and Cloudflare Worker secret storage and both changes are deployed. The application code already supports this shared-secret check. This deployment task requires a safe secret-entry workflow and coordinated release.
