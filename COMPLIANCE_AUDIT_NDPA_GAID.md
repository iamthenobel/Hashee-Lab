# Hashee Lab — NDPA / GAID implementation audit

**Assessment date:** 22 December 2026  
**Baseline:** `main`, commit `3302554208bb773e64964e7995f8d063cdf83a42`  
**Status:** Source/configuration review; not a legal opinion, certification, live penetration test, or verification of all provider contracts and production settings.

## Executive assessment

Hashee Lab is an educational chemistry web application. It processes account identifiers, contact details, profile attributes, saved conversations and user-submitted content. The likely operating model is a data controller for its own service and a data processor only where it processes personal data on another controller's documented instructions. The legal operator has not been verified from repository records; public legal notices must not name an assumed individual or entity.

The NDPA applies to processing connected with Nigeria. The NDPC GAID 2025 and the NDPC Guidance Notice on controllers/processors of major importance require a separate, fact-specific assessment. In particular, the Guidance Notice lists the education sector among relevant sectors and separately describes thresholds and classification criteria. Do not infer exemption or registration status from the platform being free.

## Existing controls observed

| Area | Existing implementation | Qualification |
|---|---|---|
| Identity | Neon Managed Better Auth; email/password and Google OAuth client flows | Production email-verification enforcement and SMTP/reset configuration require Neon Console verification |
| Passwords | Managed Better Auth stores credentials in its auth schema | Passwords are not stored in application profile tables; provider configuration and password policy need verification |
| Sessions | Neon Auth session cookie/JWT; browser obtains a Data API JWT | Cookie attributes, expiry and revocation settings need live verification |
| Database | Neon PostgreSQL and Data API | RLS policies exist for profiles, settings and chat; migration 0004 forces RLS |
| Profile | Name, age, country, occupation, education, primary use, discovery source, marketing choice | Several fields are optional but collected at signup/onboarding |
| Chat | User/assistant messages persisted for registered users | Chat content is personal data where it identifies or relates to a person; content is sent to configured AI providers |
| Uploads | PDF/DOCX/text/CSV/JSON/XML and PNG/JPEG/WEBP accepted by AI workflows | Processed in memory by application; content is sent to AI provider when included in a request |
| Analytics | First-party opt-in event collector; random pseudonymous IDs; bounded in-memory aggregates | No durable per-user event history; existing consent is local browser storage |
| Edge security | Cloudflare Worker CSP, HSTS, nosniff, referrer policy, permissions policy, Durable Object rate limits | Actual deployed rules and origin-secret configuration require dashboard verification |
| API security | Express validation, request limits, upload checks, bounded caches and generic AI-chat errors | Several AI endpoints remain unauthenticated; in-process rate limits are not a complete account abuse control |
| Hosting | Cloudflare Workers frontend/edge; Render backend; Neon Auth/database | Data locations, subprocessors, DPAs, backups and transfer safeguards must be confirmed contractually |
| External services | PubChem; optional AI providers; Google OAuth; Google Fonts | Provider-by-provider transfer, retention and training terms must be assessed; Google Fonts is loaded by the browser |

## Data inventory summary

1. **Identity/authentication:** Neon user ID, name, email, email-verification state, OAuth identity/account metadata, password credential hash and session records.
2. **Profile:** full name, age, country, occupation, education level, primary use, discovery source, marketing consent, timestamps.
3. **Workspace:** conversation titles, user prompts, assistant responses and timestamps.
4. **AI request content:** prompt/context, optional image data, extracted document text, and provider response. Uploaded files are not stored as a permanent file library by the inspected application.
5. **Preference data:** theme, source-badge preference, compact readouts, save-chat-history preference, local analytics choice and browser theme state.
6. **Analytics:** event type, allowlisted route, hashed pseudonymous visitor/session IDs and event time, held in bounded process memory.
7. **Operational/security data:** request ID, HTTP method, normalized path, status and duration; Cloudflare Durable Object rate-limit keys use client IP. Hosting providers may separately process network and access metadata under their platform terms.
8. **Beta feedback:** staging-only form records may include category, severity, summary, description, reproduction steps, expected/actual result, path and build label. Production schema/retention is not confirmed.

## Priority findings

| Priority | Gap | Required action |
|---|---|---|
| P0 | Legal controller identity/contact and DPO contact are unknown | Verify operator identity, address and privacy contact before publishing final notices |
| P0 | No end-to-end data subject request workflow | Implement authenticated access/export and a deletion request queue; establish verified execution against Neon Auth and downstream providers |
| P0 | No cookie notice/preferences interface | Add a conspicuous accept/reject/manage interface; keep optional analytics off until affirmative consent |
| P0 | Legal notice lacks lawful-basis matrix, recipient details, transfer and retention information | Replace with fact-checked notices after vendor and operator details are verified |
| P1 | Password reset UI not present in inspected frontend | Wire Better Auth reset endpoints; verify email delivery and session revocation on production branch |
| P1 | Email verification enforcement is not demonstrated by app code | Confirm Managed Better Auth settings; gate account features on verified email where configured/required |
| P1 | Public AI endpoints lack verified account identity/quotas | Assess anonymous educational use vs abuse cost; implement account/session-aware quotas before requiring login |
| P1 | Educational services/student data may trigger DPIA and major-importance analysis | Complete a certified-DPO-vetted DPIA and formal NDPC classification assessment |
| P1 | Processor contracts and international transfers not documented | Inventory actual regions/subprocessors, execute DPAs and document NDPA ss.41–43 transfer grounds |
| P1 | No incident/breach register or operational 72-hour playbook | Adopt the accompanying incident response procedure and test it |
| P2 | No durable consent evidence or privacy request register | Add consent/request records with RLS and a documented retention schedule |
| P2 | Backup deletion/retention not verified | Confirm Neon/Render/Cloudflare backup lifecycle and deletion propagation |
| P2 | No cross-user authorization test evidence | Add two-account RLS/API integration tests and run against a disposable Neon branch |

## Lawful-basis working assessment (requires controller approval)

| Processing | Proposed basis | Notes |
|---|---|---|
| Create account, authenticate, provide saved workspace | Contract / steps requested by user | Limit required profile fields to what is needed; avoid conditioning service on optional marketing consent |
| Store profile and preferences | Contract; consent only for optional fields/purposes where appropriate | Define which fields are optional and why each is needed |
| Save chat history | User-requested contract feature | Settings currently include `save_chat_history`; ensure disabling it actually prevents future persistence |
| AI prompt/file processing | Contract / user-requested feature | Clearly disclose recipients and transfers before sending; minimise and do not reuse for unrelated purposes |
| Security, abuse prevention, rate limiting | Legitimate interests, subject to documented LIA and balancing | IP processing should be proportionate, access-limited and retained only as needed |
| First-party analytics | Consent | Keep off until opt-in; withdrawal must stop future collection |
| Direct product marketing | Consent | Separate, optional, granular and revocable; maintain evidence |
| Legal claims/mandatory records | Legal obligation or establishment/exercise/defence of claims, as applicable | Identify specific legal obligation and retention period; do not use as a blanket basis |

This table is not a final legal determination. The controller must approve each purpose and basis after a documented necessity assessment and, where relying on legitimate interests, a Legitimate Interest Assessment.

## Regulatory assessment

The NDPC Guidance Notice identifies education among sectors that may constitute major-importance processing. The notice also contains separate criteria for UHL/EHL/OHL classification. Determine whether Hashee Lab is an education-sector organisation/service provider, whether its processing falls within the relevant category, actual six-month data-subject counts, and whether any other designation applies. If designated as a controller/processor of major importance, registration, DPO, audit/CAR and related obligations may follow. Do not register or claim registration without verified eligibility and authorization.

GAID Article 28 identifies circumstances requiring DPIAs, including educational services involving processing of student/pupil records and cross-border transfers. Whether Hashee Lab's present profile dataset meets that description must be assessed by a qualified/certified DPO; the fact that it collects education level does not by itself prove that it processes formal student records.

## Scope and verification limitations

- No live registration/login/reset/email-verification flow was executed.
- No production API request, destructive action or account deletion was attempted.
- Neon schema inspection confirmed the application tables and core auth user/session columns; no production migration was applied as part of this audit.
- Cloudflare/Render dashboard configuration, backup retention, vendor contracts, data residency and email delivery settings were not independently verified.
- No claim of NDPC registration, certification, audit completion or legal compliance is made.


## Legal source register (authoritative / primary sources checked)

- Nigeria Data Protection Act 2023, Act No. 37 — NDPC-hosted Federal Gazette: https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf
- NDPC General Application and Implementation Directive (GAID) 2025 — NDPC publication: https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf
- NDPC Guidance Notice on Registration of Data Controllers and Data Processors of Major Importance — NDPC publication: https://ndpc.gov.ng/wp-content/uploads/2026/01/NDP-ACT-GAID-2025-MARCH-20-1.pdf
- Cybercrimes (Prohibition, Prevention, etc.) Act 2015, as amended 2024 — amendment text and consolidated-source status should be checked by counsel: https://www.wipo.int/wipolex/en/legislation/details/22699
- Copyright Act 2022 — Nigerian Copyright Commission / Official Gazette: https://www.copyright.gov.ng/CopyrightAct/CopyrightAct2023FinalPublication1.pdf
- Federal Competition and Consumer Protection Act 2018 — Federal Competition and Consumer Protection Commission: https://fccpc.gov.ng/wp-content/uploads/2022/07/FCCPA-2018.pdf
- Child Rights Act 2003 — state judiciary-hosted copy of the Act: https://edojudiciary.gov.ng/wp-content/uploads/2022/03/Childs-Right-Act-2003.pdf

## Legal interpretation caveats

- NDPA section 31 requires parental/legal-guardian consent where consent is the basis for processing a child's personal data, subject to statutory exceptions; it also directs age/consent verification and contemplates electronic services requested by children aged 13+ subject to Commission regulation. The product's current 13+ age field is not itself a verified parental-consent mechanism. State-level Child Rights legislation and applicable jurisdiction should also be checked.
- GAID Article 19 says cookies and similar tracking tools generally require consent, with an exception for necessary cookies as defined there. The platform's localStorage/sessionStorage analytics identifiers are treated as tracking tools in the consent design.
- NDPA section 40 sets the 72-hour NDPC notification requirement for breaches likely to risk rights/freedoms and immediate communication to affected data subjects where high risk is likely.
- NDPA sections 41–43 require a lawful basis/safeguards for international transfers and documentation of the transfer basis. Provider region names alone do not establish adequacy.
- GAID Article 28 lists DPIA triggers including educational services involving student/pupil records and cross-border transfers. Whether the platform's current dataset meets those criteria is a fact-specific DPO/legal assessment.
- The Cybercrimes Act, Copyright Act and FCCPA are relevant to security, content/IP and consumer-facing terms respectively; applicability to individual clauses and enforcement procedures requires Nigerian counsel review.


## Additional infrastructure finding

The Render backend has an optional edge-proxy shared-secret middleware. Production environment inventory showed REQUIRE_EDGE_PROXY_AUTH and EDGE_PROXY_SHARED_SECRET were initially absent. A temporary configuration update was staged and then reverted to REQUIRE_EDGE_PROXY_AUTH=false because a matching Worker secret could not be safely provisioned through the connected Cloudflare management path. Therefore, direct requests to the Render origin may bypass Cloudflare Worker rate limits. This is a high-priority infrastructure remediation; do not enable the backend guard until the same secret is configured in both services and a coordinated deploy is performed.
