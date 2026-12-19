# Production Deployment Runbook

## Deployment model

Production uses Cloudflare Workers for the SPA/API edge, Render for the Express backend, and Neon for PostgreSQL, Neon Auth, and the Data API. GitHub Actions validates pull requests and pushes to main. Render is configured for automatic deployment from main. A successful CI run is not proof that Cloudflare or Render production is healthy.

## Pre-deployment gate

The GitHub Actions validate job runs frozen pnpm install, production dependency vulnerability audit, TypeScript typecheck, Vitest, Vite production build, and Wrangler Worker dry-run validation.

Configure GitHub branch protection/rulesets outside this repository to require the validate status, require the branch to be up to date, and block direct/force pushes to main. This repository change does not modify GitHub protection settings.

## Cloudflare Worker

Worker configuration is in wrangler.jsonc. Public non-secret variables are:
- BACKEND_ORIGIN=https://hashee-lab.onrender.com
- VITE_NEON_AUTH_URL
- VITE_NEON_DATA_API_URL

The same public values are supplied to Wrangler previews. Never put AI keys, database passwords, or private tokens in Worker vars.

Dashboard action required: the observed Cloudflare build configuration used npx wrangler preview as its deploy command. Change the production deploy command to npx wrangler deploy. Keep preview/build validation separate from production deployment. Confirm the custom domain and route point to the intended Worker.

## Render backend

Service: Hashee-Lab; repository iamthenobel/Hashee-Lab; branch main; Dockerfile ./Dockerfile; URL https://hashee-lab.onrender.com.

Configure the Render health-check path as /api/health/ready. The endpoint returns 200 only when required public Neon configuration exists and the Neon Data API edge is reachable. This is a reachability check, not a SQL query. Use /api/health/live for liveness.

At audit time Render had no health-check path, one free-plan instance, and auto-deploy on commit. Those dashboard settings were not changed. Store AI provider keys in Render encrypted environment settings. Never paste secrets into GitHub, logs, VITE_ variables, or Docker build args. Rotate credentials only through the provider and deployment secret store, with a coordinated rollout.

## Neon

Use the production branch only for production. Verify Neon Auth and Data API are enabled for that branch and confirm RLS policies before release. Frontend URLs are public; database connection strings and role passwords are private.

No scheduled snapshot policy was returned during the audit. Configure automatic snapshots/backup retention supported by the account plan, and separately schedule encrypted logical exports if required by the recovery objective. Test restoration into a new branch before changing production traffic.

## Deployment sequence

1. Open a pull request; wait for required checks, review the diff, and run staging smoke tests when a staging stack exists.
2. Merge only after the protected-branch gate passes. Render currently auto-deploys from main; monitor the Render deploy until live.
3. Deploy the Worker using the Cloudflare production deployment workflow/command npx wrangler deploy. Do not use wrangler preview as a production deploy command.
4. Verify the Worker serves the homepage and runtime config, then verify /api/health/live and /api/health/ready through the public Worker origin.
5. Exercise login, an authenticated Neon Data API read/write path, a representative chemistry API route, and an outbound PubChem lookup.
6. Review Render logs/metrics and Cloudflare observability for elevated latency, 5xx responses, or proxy timeouts. Record the deployed commit SHA and rollback target.

## Health endpoints

| Endpoint | Purpose | Expected response |
|---|---|---|
| GET /api/health | Backward-compatible process/cache diagnostic | 200 while process is serving |
| GET /api/health/live | Liveness | 200 if the process can serve requests |
| GET /api/health/ready | Required config and Neon Data API edge reachability | 200 ready; 503 if config is missing or Neon edge cannot be reached |

Readiness intentionally does not execute SQL. A successful probe does not prove credentials, RLS, Neon Auth, or a particular query are functioning. Add an authenticated synthetic transaction to external monitoring if required.

## Rollback

- Render: select the last known-good deploy in the Render dashboard and roll back. Verify health endpoints and API behavior. Do not roll back database schema changes without a compatible migration plan.
- Cloudflare: redeploy the last known-good Worker version from dashboard/version history. Verify the public domain and API proxy.
- Neon: do not reset or overwrite the production branch during an application rollback. For data recovery, follow DISASTER_RECOVERY.md.
- Secrets/configuration: restore the previous known-good configuration from the secret manager/dashboard. Do not copy secrets into source control.

## Monitoring and release acceptance

Set independent uptime checks for the homepage and both health endpoints. Alert on sustained 5xx rates, p95 latency regression, Render deploy failures, restarts/OOM, Worker proxy 504s, Neon compute unavailability, storage growth, and missed backups. Route alerts to an owned on-call destination. External alerting and error tracking are not configured by this repository change.

A release is accepted only after CI passes, Render deploy is live, Worker deploy is verified, readiness returns 200 through the public route, authenticated Neon operations work, and monitoring shows no sustained error/latency regression. Record actual timestamps and commit IDs; never infer deployment success from a merged PR alone.
