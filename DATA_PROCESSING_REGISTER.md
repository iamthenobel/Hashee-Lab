# Hashee Lab — Record of Processing Activities (working register)

**Version:** 0.1 · **Review date:** 22 December 2026  
**Controller identity:** NOT VERIFIED — must be completed before external publication.  
**DPO/privacy contact:** NOT APPOINTED/VERIFIED — do not publish a fabricated contact.

This is a working Article 7 / accountability register based on inspected source code and configuration. Confirm actual production settings, contracts, recipients and processing locations before treating it as final.

| Activity | Data subjects | Data categories | Purpose | Proposed lawful basis | Systems / recipients | Retention decision |
|---|---|---|---|---|---|---|
| Registration/authentication | Account holders | ID, name, email, password hash, verification status, OAuth identifiers | Account access and security | Contract; security legitimate interest where documented | Neon Managed Better Auth | Account life + defined closure/claims period; confirm with counsel |
| Profile | Registered users | Name, age, country, occupation, education, primary use, discovery source | Personalisation and service improvement | Contract for necessary fields; consent or legitimate interest only where separately justified | Neon PostgreSQL Data API | Account life; optional fields should be removable |
| Workspace settings | Registered users | Theme, display preferences, chat-history toggle | Remember user choices | Contract | Neon PostgreSQL | Account life |
| Saved chats | Registered users | Conversation titles, prompts, assistant messages, timestamps | Save and retrieve requested conversation history | Contract | Neon PostgreSQL; AI provider for request processing | Account life or until user deletes; legal hold exception documented |
| AI chat/image/document workflows | Guest and registered users | Prompts, images, extracted text, request metadata | Fulfil user-requested AI feature | Contract/steps requested by user; legal basis and transfers to be reviewed | Backend on Render; configured AI provider(s) | App handles transient request data in memory; provider retention must be verified |
| Compound lookup | All visitors | Compound query (may reveal research interests; not necessarily personal data) | Retrieve PubChem compound information | Legitimate interest / requested feature | Render backend; PubChem/NCBI | Bounded server cache; verify cache TTL |
| First-party analytics | Visitors who opt in | Event, allowlisted route, pseudonymous visitor/session hashes, timestamp | Usage measurement | Consent | Browser; Render process memory | Process memory bounded to 50,000 records; not durable |
| Security/rate limiting | Visitors | Client IP at Cloudflare edge; request metadata | Abuse prevention and service security | Legitimate interest, documented LIA required | Cloudflare Worker/Durable Objects; Render logs | Provider-specific retention to be confirmed |
| Product marketing | Users who opt in | Email and marketing-consent flag | Direct marketing | Consent | Neon profile; email provider only if configured | Until withdrawal; minimal suppression record if legally justified |
| Beta feedback | Beta participants | Feedback content, category, severity, reproduction details, path/build label | Staging issue triage | Consent or legitimate interest, subject to documented notice/LIA | Staging Neon database | Not finalised; set a short operational retention window before invitations |

## Data flow / recipients

- **Neon:** Managed Better Auth and PostgreSQL/Data API; production project observed in AWS us-west-2 endpoint naming. Confirm current service region and subprocessors in the contract.
- **Cloudflare:** Worker static hosting, edge proxy, rate limiting, security headers and request processing; global edge processing may involve international access/transfer. Confirm account settings and contractual terms.
- **Render:** Express backend hosting and deployment; confirm region, log/backup retention and subprocessors.
- **AI providers:** repository configuration permits a managed Manus runtime and optional OpenAI, Gemini, Groq and OpenRouter fallbacks. The provider actually selected per request depends on deployment configuration; obtain provider-specific DPA, retention, training, subprocessors and transfer details. Do not state that all providers receive data.
- **Google:** OAuth identity provider where a user chooses Google sign-in; Google Fonts is also requested by browsers for the site's Inter and IBM Plex Mono fonts and may process IP/browser request metadata.
- **PubChem/NCBI:** compound lookup service. Compound queries are sent to PubChem; avoid describing query terms as personal data without context.

## Data subject groups and vulnerability

The audience includes university students and science enthusiasts. The signup form accepts age 13+, which means children may attempt to register. The controller must decide whether to exclude children, establish a lawful child-consent/parental-authorisation path, or support a separately assessed child service. A generic age checkbox is not sufficient evidence of valid child consent.

## Required confirmations

1. Legal controller name, address, privacy email and DPO details.
2. Whether the operator is a natural person, company, university, NGO or another organisation.
3. Actual user counts for the preceding six months and user locations.
4. Actual AI provider selected in production and each provider's region/retention/training terms.
5. Neon, Render and Cloudflare processing regions, backup and log retention.
6. Whether users can upload student records or other sensitive personal data.
7. Whether direct marketing is sent and which email provider handles it.
8. Whether the production beta feedback feature is enabled.
9. Whether analytics has been enabled by any users and whether historic identifiers/events remain in process memory.
10. Whether any formal records must be retained for legal, tax, security or dispute purposes.


## Additional privacy operations introduced by this implementation

| Activity | Data categories | Purpose | Access / retention |
|---|---|---|---|
| Privacy request intake | Authenticated user ID, request type, user-entered details, status and timestamps | Record and handle access, correction, erasure, restriction, objection, portability and consent-withdrawal requests | RLS restricts read/insert to the owning authenticated account; admin-only verified-email RPC provides review. Retention requires controller approval. |
| Consent evidence | User ID, analytics/marketing choice, granted/withdrawn boolean, notice version and timestamp | Evidence of consent changes for authenticated users | Append-only for the user; no public/anonymous read. Proposed schedule in DATA_RETENTION_SCHEDULE.md. |
| Account data export | Account ID/email/name, profile, settings, conversations and messages | Deliver a user-requested machine-readable copy | Generated in the browser from RLS-protected Data API records; file is downloaded locally and not uploaded by this feature. |

The privacy request queue records intake and status only. It does not automatically delete Managed Better Auth accounts, processor records or backups. Do not represent the queue as a complete erasure operation.
