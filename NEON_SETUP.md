# Neon staging setup

This repository is linked to the separate Neon staging project, not the production project.

- Project: `Hashee Staging`
- Project ID: `nameless-river-54859956`
- Branch: `production` (the branch name inside the staging project)
- Region: `aws-us-east-2`
- Neon Auth: enabled (Managed Better Auth)
- Data API: enabled for the existing PostgREST-style browser data client
- AI Gateway: enabled
- Neon Functions: `healthcheck` deployed
- Realtime: enabled; allowed origins are localhost and the intended staging Render origin

## Repository configuration

`neon.ts` declares Postgres, Auth, Data API, AI Gateway, Realtime, and the healthcheck Function. `.neon` is intentionally gitignored: each developer links their own working directory to the correct branch.

The application continues using its existing Express backend on Render and its existing `@neon/auth` browser client. The app's Data API usage is preserved rather than replaced with a new database driver. The Neon Functions healthcheck is a separate staging diagnostics endpoint; it does not replace the Express API.

## Local CLI setup

Run these commands from the repository root on a machine with Node.js and npm:

```bash
npm i -g neon@latest
neon --version
neon login
```

If the login command opens a browser, complete the sign-in there. If the browser flow times out or fails, run `neon login` again and finish the browser flow before continuing.

Then link the existing staging project and pull its environment:

```bash
neon link --org-id org-calm-scene-64203933 --project-id nameless-river-54859956 --branch production -y
neon deploy --env .env.local
neon env pull
```

If the CLI reports that `.env` already exists, use the existing file consistently instead of overwriting it. Do not commit `.env` or `.env.local`.

The CLI should populate branch-managed values such as `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NEON_AI_GATEWAY_BASE_URL`, `NEON_AI_GATEWAY_TOKEN`, and `NEON_REALTIME_URL` / `NEON_REALTIME_SECRET` where applicable. Keep the Realtime secret and AI Gateway token server-side. Only `VITE_NEON_AUTH_URL` and `VITE_NEON_DATA_API_URL` belong in browser-visible configuration; the Vite-prefixed aliases in `.env.example` are the public endpoints, not credentials.

## Staging environment variables

The staging public endpoints are recorded in `.env.example`. Configure the same values in the staging Render service once that service exists:

- `VITE_NEON_AUTH_URL`
- `VITE_NEON_DATA_API_URL`
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_JWKS_URL`
- `NEON_AI_GATEWAY_BASE_URL`
- `NEON_AI_GATEWAY_TOKEN`
- `NEON_FUNCTIONS_HEALTH_URL`

Do not put `NEON_AI_GATEWAY_TOKEN`, `NEON_REALTIME_SECRET`, or `DATABASE_URL` in any `VITE_*` variable.

## Database schema and RLS

Migrations `0001` through `0004` have been applied to the empty staging branch. The migration uses Neon Data API's `anonymous` database role (not `anon`) for the beta-feedback insert-only path. The user-owned profile, settings, conversation, and message tables have RLS enabled and forced. The production Neon project was not modified.

The staging database currently has the four app tables and the Managed Auth schema. Verify access with two separate staging accounts before using this branch for real user data.

## Service verification

The deployed healthcheck endpoint is:

`https://br-wandering-sun-bnsjq5hu-healthcheck.compute.c-10.us-east-2.aws.neon.tech/`

The authenticated AI Gateway catalog check is:

`https://br-wandering-sun-bnsjq5hu-healthcheck.compute.c-10.us-east-2.aws.neon.tech/ai-gateway`

It returned HTTP 200 with `{"status":"ok","modelCount":25,"enabledModelCount":0}`. The gateway credential works, but no model is currently enabled because this Neon organization has not purchased prepaid AI Gateway credits. Add a payment card and buy credits from Neon Console → Billing before expecting chat or reaction analysis to use the gateway.

The root healthcheck returned HTTP 200 with:

```json
{
  "status": "ok",
  "service": "hashee-neon-functions",
  "branch": "production",
  "databaseConfigured": true,
  "authConfigured": true,
  "aiGatewayConfigured": true
}
```

The Neon Auth JWKS endpoint is publicly reachable. Unauthenticated requests to the Data API and AI Gateway correctly return HTTP 401; this confirms those endpoints are protected, not that an authenticated data or model request has succeeded.

## Important boundaries

- The staging Render service has not yet been created; the existing Render service is production and was not changed. The trusted staging origin configured in Neon is `https://hashee-lab-staging.onrender.com`, plus `http://localhost:3000`. Confirm that hostname when creating the staging service.
- Realtime is provisioned and its allowed origins are set, but it is not used by the current UI. Neon Realtime currently rejects subscriptions to RLS-enabled tables, and this app's user-owned tables are intentionally RLS-protected. Do not disable RLS to make subscriptions work.
- The AI Gateway provider is wired into text chat and reaction analysis. The Function successfully authenticated to `/v1/models` and listed 25 models, but zero were enabled. Add a payment card and purchase prepaid credits before model inference can succeed; no billable inference was run during this setup.
- The `healthcheck` Function is a diagnostics endpoint, not an authenticated application API. Do not add private data or mutations to it.
- A local `npm run build`, app start, and signed-in end-to-end browser test still need to be run from a checkout with the CLI-generated environment. GitHub CI should provide the remote build/typecheck/test verification after these commits.
