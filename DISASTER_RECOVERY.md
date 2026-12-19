# Disaster Recovery Plan

## Current posture

Production uses Neon PostgreSQL 18 on AWS us-west-2 and a single Render free-plan backend instance in Oregon. Neon reported 6-hour project history retention and no configured automatic snapshot schedule during the audit. Cloudflare Worker observability is enabled; no independent uptime monitor or external error-tracking integration was detected.

These facts do not establish a tested backup or high-availability posture. The objectives below are proposed targets, not guaranteed service levels.

## Proposed recovery objectives

| Scenario | Initial target | Qualification |
|---|---:|---|
| Worker rollback | RTO 30 minutes | Requires a known-good version and working deploy access. |
| Backend outage | RTO 60 minutes | Current single-instance/free plan can take longer. |
| Database corruption/deletion | RTO 4 hours; RPO 24 hours | Only after daily backups and restore drills exist. |
| Regional/provider outage | RTO 1 business day | Requires secondary-region strategy and tested data restore. |

Formalize RPO/RTO only after backup frequency, retention, restore throughput, and ownership have been measured.

## Backup strategy to implement

1. Neon managed snapshots/PITR: enable the strongest automatic snapshot/history policy supported by the account plan and set retention to the approved RPO. The audit did not find a scheduled snapshot configuration.
2. Logical exports: schedule pg_dump --format=custom with a least-privilege role and private, unpooled Neon connection. Store exports encrypted in a separate account/region with object versioning and restricted access. The application currently uses Neon Data API and does not need a backend pool; direct DB credentials should be used only by the backup job.
3. Configuration backup: retain versioned copies of Worker config, Render settings, Neon Auth/Data API configuration, migrations, and runbooks. Never store secret values in the repository.
4. Verification: record backup timestamp, database/branch identifier, file size, checksum, encryption state, and job result. Alert on missed or invalid backups.
5. Restore testing: restore the latest backup to a new Neon branch/project at least quarterly, run schema/data integrity checks, and measure restore time. Never test by resetting production.

## Recovery procedures

### Declare and triage

- Declare an incident and assign incident commander, technical lead, and communications owner.
- Capture UTC start time, affected services, commit/deploy IDs, symptoms, and recent changes.
- Check Cloudflare Worker health/observability, Render events/deploys/metrics, and Neon branch/compute state.
- Preserve relevant logs. Do not expose credentials or personal data in incident channels.

### Cloudflare Worker failure

- Determine whether failure is limited to static assets or /api/*.
- Roll back to the last known-good Worker version.
- Verify /, /runtime-config.js, /api/health/live, and /api/health/ready.
- Confirm BACKEND_ORIGIN points to the intended Render service and public Neon URLs match the intended environment.

### Render backend failure

- Inspect Render events, deploy logs, CPU, memory, instance count, and HTTP latency/error metrics.
- Roll back to the last known-good deploy if the failure followed a release.
- Restart/redeploy through Render after preserving diagnostic logs.
- Verify liveness/readiness and representative chemistry, PubChem, and AI routes.
- If resource exhaustion recurs, upgrade the service plan and investigate memory/CPU profiles before scaling.

### Neon outage or data corruption

- Determine whether the issue is compute availability, auth, Data API configuration, RLS, schema migration, or actual data loss.
- For availability incidents, avoid destructive branch operations; inspect Neon status and branch/compute state.
- For corruption, select the newest verified snapshot/export preceding the incident and restore it to a new branch/project.
- Validate PostgreSQL version, schema migrations, row counts, critical user/profile/chat records, RLS policies, Neon Auth integration, Data API configuration, and application smoke tests.
- Re-provision/reconfigure Neon Auth and Data API on the recovery branch as required. Branch-specific auth endpoints and trusted origins must be reviewed.
- Obtain explicit approval before changing production traffic. Update public Neon URLs only after validation and a rollback plan.
- Keep the damaged source branch intact until investigation and recovery validation are complete.

### Secret compromise

- Revoke/rotate the affected provider or database credential at its issuer.
- Update deployment secret storage, redeploy the affected service, and verify dependent requests.
- Review access logs and recent deployments for misuse. Never commit replacement secrets.
- Remember that VITE_* values are public configuration, not secret material.

## Data integrity checks

After restoration:
- Confirm expected schema and migration versions.
- Compare critical table row counts and key constraints with backup metadata.
- Verify RLS is enabled and policies isolate users.
- Test login and authenticated reads/writes using a non-production test account.
- Verify representative conversations, profile/settings records, and timestamps.
- Run application tests and public health/smoke checks.
- Record discrepancies and obtain data-owner sign-off before production cutover.

## Communications and closure

Maintain an incident timeline, user impact summary, recovery actions, data-loss assessment, and follow-up owners. Close only after service health is stable, monitoring is green, backups resume, and a post-incident review captures root cause and prevention work.
