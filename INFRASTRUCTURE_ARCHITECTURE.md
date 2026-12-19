# Infrastructure Architecture

## Production topology

```mermaid
flowchart TD
  U[Browser] --> CF[Cloudflare Worker and static assets]
  CF -->|/api/*| R[Render Express backend]
  U -->|Neon Auth and Data API| N[Neon PostgreSQL]
  R -->|HTTPS| P[PubChem]
  R -->|HTTPS| AI[Configured AI providers]
```

Cloudflare serves the Vite SPA and forwards /api/* to Render. Render is the API origin at https://hashee-lab.onrender.com. The browser communicates directly with Neon Auth and the Neon Data API. The Express backend does not currently open PostgreSQL connections and has no PostgreSQL driver or managed connection pool. DATABASE_URL being present in Render is not evidence of an active backend database pool.

## Audited infrastructure

| Component | Observed state | Implication |
|---|---|---|
| Cloudflare Worker | hashee-lab; static assets; API proxy; observability enabled | Single public entry point. The production build command must deploy with wrangler deploy, not wrangler preview. |
| Render | Hashee-Lab; Docker web service; Oregon; free plan; one instance; auto-deploy from main | No instance redundancy; cold starts/suspension and resource limits affect availability. |
| Render health check | No health-check path configured | Configure /api/health/ready in Render after validating it. |
| Neon | PostgreSQL 18; AWS us-west-2; production branch active; autoscaling 0.25–2 CU | Cross-provider network dependency and regional latency need monitoring. |
| Neon backups | No automatic snapshot schedule returned; history retention 6 hours | History retention is not a backup. Configure and test a supported backup policy. |
| Docker | Node 22 Alpine; Vite build and Express runtime | Docker context now excludes local secrets; runtime runs as the unprivileged Node user. |
| CI | GitHub Actions on pull requests and main pushes | Typecheck, tests, build, production dependency audit, and Wrangler dry-run are included. |

## Request and data paths

1. Browser static routes and assets are served by Cloudflare.
2. Browser requests under /api/* are forwarded to Render. The Worker applies a 30-second upstream deadline and returns 504 on timeout/failure.
3. Browser loads public Neon Auth/Data API URLs from /runtime-config.js. These URLs are public configuration, not credentials.
4. Authenticated browser data requests use Neon Auth tokens and Neon Data API policies/RLS. CORS is not an authorization boundary.
5. Render makes outbound requests to PubChem and configured AI providers. Provider keys remain server-side in Render environment secrets.

## Reliability bottlenecks

- Single Render free-plan instance: no multi-instance failover or guaranteed always-on capacity. Upgrade and configure at least two instances before claiming high availability.
- Render health-check path was empty at audit time. Liveness and readiness endpoints now exist in code, but the Render dashboard setting still requires configuration.
- No dedicated staging stack was found. Render pull-request previews are disabled and the Neon project has only its production branch. Cloudflare preview builds alone do not isolate backend/database state.
- No scheduled Neon snapshot policy was found.
- No external error tracker or independent uptime monitor was found.
- In-memory caches and rate limits are process-local and reset on restart; they are not shared across replicas.
- Express does not use a direct database pool. If backend-owned SQL access is introduced later, use a pooled Neon connection for runtime and an unpooled connection for migrations.

## Environment and secret boundaries

Public browser values: VITE_NEON_AUTH_URL and VITE_NEON_DATA_API_URL. They must never contain passwords or API keys.

Worker variables: BACKEND_ORIGIN and the two public Neon URLs. These are configuration, not secrets.

Render secrets: AI provider API keys and future private credentials. Store them in Render encrypted environment settings or an approved secret manager. Never commit them, pass them as VITE_ variables, include them in Docker build args, or log them.

DATABASE_URL and DATABASE_URL_UNPOOLED are server-only connection settings. The current backend does not consume a direct database connection.

The .dockerignore file excludes .env, .git, node_modules, and local build artifacts from the Docker context.

## Environment separation target

Production is the only fully provisioned environment observed. Before introducing staging, create a separate Render service, isolated Neon branch/project with its own auth configuration, and distinct Cloudflare Worker name/route. Staging must not share production database credentials or AI secrets. Require PR validation and staging smoke tests before protected merge to main.

## Monitoring signals

Collect and alert on Worker request count, error rate, duration, and proxy 504s; Render request count, p50/p95/p99 latency, 5xx rate, CPU, memory, instance count, and deploy failures; Neon compute state, connections, saturation, storage growth, query latency, and backup success. Add synthetic checks for /, /api/health/live, and /api/health/ready.

The application now emits JSON request logs with request ID, method, path, status, and duration. No external error-tracking or uptime-alert integration was detected during this audit.
