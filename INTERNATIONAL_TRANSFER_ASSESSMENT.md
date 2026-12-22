# Hashee Lab — international data transfer assessment worksheet

**Status:** Pending operator and DPO completion. A provider's US region or global edge presence is not, by itself, a lawful transfer mechanism.

## Transfer inventory to confirm

| Recipient | Likely location / transfer issue | Personal data in scope | Required evidence |
|---|---|---|---|
| Neon Managed Auth/PostgreSQL | Production endpoint indicates AWS us-west-2 | Auth identity, account/profile, sessions, chats | DPA, actual region confirmation, subprocessors, applicable NDPA s.41 basis, transfer instrument, backup retention |
| Cloudflare Workers/Durable Objects | Global edge network; processing/access may occur in multiple countries | IP/rate-limit keys, request metadata, application traffic | DPA, regional controls if available, global transfer terms, subprocessor list, retention |
| Render | Region not confirmed from repository | Transient AI requests, logs and backend data | DPA, exact service region, subprocessors, logs/backups, transfer basis |
| Selected AI provider | Provider and region vary by deployment configuration | Prompt, context, uploaded image/document text, response | Identify provider per request; DPA/API terms; training/retention settings; regions; subprocessor and onward-transfer terms |
| Google OAuth | Provider infrastructure may process identity data internationally | Email, name, profile image, OAuth subject | OAuth terms, privacy notice, data minimisation and transfer assessment |
| PubChem/NCBI | External scientific data service | Compound query terms; potentially personal if combined with identifying context | API terms, logs and retention; do not send account identifiers |

## Required assessment steps

1. Map each actual destination country and any onward recipient.
2. Determine whether an NDPC adequacy determination applies to that country, sector or instrument.
3. If not, identify the specific section 43 derogation or appropriate safeguard that applies; do not assume consent is the default or only route.
4. Where relying on contractual clauses, verify enforceability, data-subject rights, onward transfer, government-access safeguards and supplementary measures.
5. Complete a transfer impact assessment for the actual destination and data categories.
6. Document the transfer basis, recipient, date, purpose, categories, safeguard and review date in the RoPA.
7. Disclose material recipients/transfers in the privacy notice before processing.
8. Review on vendor, region, purpose, law or subprocessor changes.

## Current conclusion

International processing is likely because the Neon production endpoint is in AWS us-west-2 and Cloudflare operates globally. The exact Render and AI provider locations are not verified. No adequacy conclusion, transfer approval or DPA execution is claimed. A qualified Nigerian privacy professional must review the applicable NDPA sections 41–43 and GAID Article 45/Schedule 5 before production reliance.
