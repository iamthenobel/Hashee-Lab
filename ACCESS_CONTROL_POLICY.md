# Hashee Lab — internal access-control policy

## Principles

- Least privilege, named accounts, individual accountability and MFA where supported.
- No shared administrator credentials.
- No production database password, Neon API key, AI provider key, Cloudflare token or Render secret in source control, browser code, runtime config or logs.
- Access to production data is restricted to personnel with a documented operational need.
- Administrative access is reviewed at least quarterly and immediately after role changes or departure.

## Roles

- **Platform operator:** accountable for processing purposes, lawful basis, retention, processor agreements and rights responses.
- **Technical maintainer:** deploys code and maintains services; production data access only when necessary.
- **DPO/privacy adviser:** independently advises on privacy compliance, DPIA, rights and incidents; access is limited to assigned duties.
- **Support reviewer:** handles privacy requests using the minimum data needed; no access to passwords or authentication secrets.
- **Vendor personnel:** access only under processor contracts, confidentiality terms and approved support procedures.

These are role definitions, not evidence that any named person has been appointed.

## Technical controls

- Browser data access uses a Neon Auth JWT and PostgreSQL RLS.
- User-owned tables must have RLS enabled and forced where supported, with explicit ownership checks.
- Public/anonymous roles receive no access to personal profile, chat, privacy-request or consent tables.
- Admin-only RPC functions must enforce identity and verified role/email in the database, not just in frontend UI.
- Production credentials are stored in Render/Cloudflare/Neon secret stores.
- Rotate credentials after exposure, personnel changes or suspected compromise.
- Log administrative actions without recording credentials, chat content or unnecessary personal data.

## Review

Maintain an access register with account, role, systems, grant date, approver, last review and revocation date. Review quarterly and after incidents. Remove dormant accounts and obsolete tokens promptly.
