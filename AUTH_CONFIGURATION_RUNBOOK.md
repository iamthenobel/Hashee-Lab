# Neon Managed Better Auth — production configuration record

**Verified:** 22 December 2026 against Neon project restless-sunset-34384183, branch br-empty-union-bfa9kkiu (production). No secret values are included here.

## Existing configuration observed

- Provider: Managed Better Auth.
- Email/password sign-in: enabled.
- Email verification: OTP.
- Email verification required before sign-in: was disabled at audit start.
- Verification email on sign-up/sign-in: was disabled at audit start.
- Revoke all sessions after password reset: was disabled at audit start.
- Email provider: Neon's shared sender (auth@mail.myneon.app).
- Google OAuth configured.
- Production trusted origins include https://lab.hashee.space, plus older Netlify, workers.dev, Render and localhost origins.
- allow_localhost was true at audit time; removal of stale origins/localhost was attempted but the Neon management call returned HTTP 401, so no change was made.
- The database contained 4 users at inspection time; 0 were unverified.

## Configuration change applied

The production Managed Better Auth configuration was updated to:
- require email verification before sign-in;
- send verification email on sign-up and sign-in;
- use OTP verification;
- automatically sign in after successful verification;
- revoke all sessions after password reset.

This setting change is live in Neon Auth, independently of the application code PR. No user account or password was modified. Because all four existing accounts were verified at the time of change, no currently observed account was blocked.

## Application changes

- Added OTP-based password-reset request and reset screens using Managed Better Auth email OTP methods.
- Added a 12-character minimum in the application forms.
- Added email-verification OTP entry/resend support and an application gate for explicitly unverified sessions.
- Password reset UI uses a generic account-existence response.
- Reset and verification flows depend on the Neon Auth email provider delivering one-time codes.

## Important limitations

The Managed Auth API configuration inspected does not expose a server-side minimum-password-length setting through the available Neon configuration operation. The 12-character requirement is enforced in the Hashee Lab UI/client wrapper, not proven against direct API calls. Confirm whether the Managed Better Auth deployment enforces a stronger password policy; do not describe the 12-character rule as server-enforced until tested.

The shared Neon sender is used. Configure a verified custom SMTP sender on the production branch if the operator needs branded delivery, delivery monitoring or a contractual email processor arrangement. Do not change SMTP credentials through source code.

## Verification checklist

- [ ] Trigger verification email for a new test account on a disposable branch.
- [ ] Confirm OTP delivery and expiry.
- [ ] Confirm unverified user cannot sign in.
- [ ] Confirm verified user can sign in.
- [ ] Confirm password-reset request returns a generic response for unknown addresses.
- [ ] Confirm reset OTP is single-use/expiring and successfully changes password.
- [ ] Confirm all other sessions are revoked after reset.
- [ ] Confirm OAuth account email verification behaviour.
- [ ] Confirm the shared sender or custom SMTP provider meets deliverability and processor requirements.


## Edge-proxy secret status

Render environment inventory confirmed the backend service. REQUIRE_EDGE_PROXY_AUTH is currently false. EDGE_PROXY_SHARED_SECRET has no verified matching Cloudflare Worker secret. Direct origin access remains possible until a strong secret is set in both secret stores and both services are deployed together. Do not turn the guard on prematurely, or all proxied API requests will fail.
