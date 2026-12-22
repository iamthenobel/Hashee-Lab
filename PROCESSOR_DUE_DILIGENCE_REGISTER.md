# Hashee Lab — Processor and subprocessor due-diligence register

**Status:** Initial inventory from source/configuration; contractual and region verification outstanding.

| Provider / service | Observed role | Data potentially exposed | Evidence required before production approval |
|---|---|---|---|
| Neon Managed Better Auth + PostgreSQL/Data API | Identity/authentication and database processor | Account/profile, sessions, credentials hashes, preferences, chats | DPA, current subprocessors, service region, backup retention, security controls, deletion API/SLAs, transfer safeguards |
| Cloudflare Workers / Durable Objects | Edge hosting, proxy, static assets, rate limiting | IP address, request path/headers, runtime logs, public site data | DPA, global processing/transfer terms, logs/retention, incident notice SLA, account configuration |
| Render | Backend hosting and application logs | API request metadata, transient request data, application runtime | DPA, region, log/backup retention, incident response, deletion and access controls |
| Managed Manus runtime (if enabled) | AI inference processor | User prompt/context and included files/images | Confirm active deployment usage, DPA, retention/training policy, regions, subprocessors, opt-out controls |
| OpenAI (optional fallback) | AI inference processor | Prompt/context and included files/images when selected | Confirm whether enabled, API DPA, training/retention settings, region, subprocessors |
| Google Gemini (optional fallback) | AI inference processor | Prompt/context and included files/images when selected | Confirm whether enabled, enterprise/API terms, retention/training, region, subprocessors |
| Groq (optional fallback) | AI inference processor | Prompt/context and included files/images when selected | Confirm whether enabled, DPA, retention/training, region, subprocessors |
| OpenRouter (optional fallback) | AI routing/provider aggregator | Prompt/context and included files/images when selected; potentially downstream model provider | Confirm whether enabled, data-use controls, downstream routing, retention, region, subprocessors |
| Google OAuth | Authentication identity provider | Email, profile name, profile image and OAuth identifiers | OAuth configuration, privacy terms, transfer and data minimisation review |
| PubChem / NCBI | External scientific data service | Compound lookup terms and request metadata | Terms/API usage, logging, region and retention; do not send account identifiers |
| Google Fonts | External font delivery service referenced by index.html | Visitor IP address, browser/network metadata and font request metadata | Consider self-hosting to reduce third-party network disclosure; confirm applicable Google terms and transfer disclosures |

## Mandatory processor checklist

- [ ] Written data processing agreement covering NDPA/GAID requirements.
- [ ] Documented subject matter, duration, nature and purpose of processing.
- [ ] Personal-data categories and data-subject categories.
- [ ] Confidentiality obligations for authorised personnel.
- [ ] Appropriate technical/organisational measures and evidence.
- [ ] Subprocessor authorisation, list, change notice and flow-down terms.
- [ ] Assistance with data-subject rights, DPIA, regulator enquiries and breach response.
- [ ] Processor breach notification without undue delay and sufficient detail to meet controller deadlines.
- [ ] Return/deletion at end of service, including backups where technically feasible.
- [ ] Audit/evidence rights and security assurance.
- [ ] International transfer mechanism and destination country assessment.
- [ ] No secondary use, sale or model training on user content unless specifically authorised and lawfully disclosed.

Do not state that a provider is contractually approved until the relevant agreement and settings have been reviewed.
