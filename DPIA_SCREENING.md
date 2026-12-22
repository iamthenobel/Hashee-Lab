# Hashee Lab — Data Protection Impact Assessment (DPIA) scoping worksheet

**Status:** Screening document only — not a completed DPIA.  
**Prepared:** 22 December 2026  
**Required reviewer:** A suitably qualified/certified DPO; GAID Article 28 requires a certified DPO to vet a DPIA and identifies circumstances where filing is required.

## Processing under review

Hashee Lab is an educational chemistry platform with account registration, profile data, saved AI chat history, AI document/image processing, optional first-party analytics and third-party infrastructure/AI processors.

## DPIA screening

| Screening question | Current observation | Decision |
|---|---|---|
| Educational service processing student/pupil records? | Signup collects age, education level, occupation, country and purpose. Formal enrolment/assessment records were not identified. | Legal/DPO review required; determine if the educational-services criterion applies |
| Children or vulnerable users? | Registration UI accepts ages 13–17. | High-priority child-data assessment; current age gate alone does not prove parental consent or lawful processing |
| Innovative/high-risk technology? | AI processing accepts prompts, documents and images and sends them to configured model providers. | Assess provider terms, retention, model training, prompt injection, sensitive data and international transfers |
| Systematic monitoring/profiling? | Opt-in analytics tracks limited route/event counts with pseudonymous IDs; no behavioural ad profile observed. | Consent and minimisation controls; confirm no additional vendor tracking |
| Cross-border processing? | Neon region naming indicates AWS us-west-2; Cloudflare global edge and Render/AI provider regions need confirmation. | Treat as likely cross-border until verified; assess NDPA ss.41–43 and GAID Schedule 5 |
| Sensitive personal data? | No intended sensitive-data collection, but free-text prompts/uploads can contain sensitive data. | Provide warnings, minimise retention and define response process |
| Large scale? | Production six-month data-subject count not established. | Obtain counts and assess NDPC major-importance thresholds |

## Data flows

1. Browser → Neon Auth for registration/login/session.
2. Browser → Neon Data API for authenticated profile/settings/chat operations; PostgreSQL RLS is intended to isolate user rows.
3. Browser → Cloudflare Worker → Render Express for application APIs and AI workflows.
4. Render → configured AI provider for prompt/context and optional image/document content.
5. Render → PubChem for compound queries.
6. Cloudflare Worker → Durable Object rate limiter using client IP as a key.
7. Browser → first-party analytics endpoint only after analytics opt-in; server aggregation is currently in memory.

## Necessity and proportionality

- Reassess whether age, occupation, education level, country and discovery source are all necessary for the free educational service.
- Make nonessential profile fields optional and explain their purpose.
- Keep marketing consent separate from account creation and service access.
- Keep analytics disabled by default; do not collect prompt contents, formulas, file contents, email or account IDs in analytics.
- Provide an accessible way to export, correct, object, restrict and request erasure.
- Do not retain uploaded files as a permanent library unless a separate feature and notice are introduced.

## Principal risks and mitigations

| Risk | Inherent risk | Proposed mitigation | Residual risk |
|---|---|---|---|
| Account compromise / session theft | High | Verified email, secure provider settings, MFA option where available, session revocation, rate limits, least privilege | Medium |
| Cross-user access to chats/profile | High | Forced RLS, no anon grants, two-account integration tests, auth token validation | Low–Medium after tests |
| AI provider secondary use / cross-border exposure | High | DPA, provider configuration review, no training/retention where available, user notice, data minimisation | Depends on provider contracts |
| Child data collected without valid authority | High | Restrict under-18 registration or implement verified parental authorisation and child-specific notice | Depends on product decision |
| Excessive retention in chats/logs/backups | Medium–High | Approved schedule, user delete, provider purge, backup expiry and deletion tombstones | Medium |
| Unauthorised deletion or denial of access | Medium | Authenticated requests, explicit confirmation, legal-hold review, audit trail | Low–Medium |
| Analytics without valid consent | Medium | Central consent gate, reject option, no pre-consent event transmission, withdrawal test | Low after tests |

## Required actions before approval

- [ ] Confirm controller identity, DPO and contact channel.
- [ ] Confirm whether children under 18 are permitted; obtain counsel's assessment of NDPA s.31 and GAID Article 18.
- [ ] Complete processor contracts and international transfer assessments.
- [ ] Confirm all production AI providers, regions and retention/training settings.
- [ ] Verify email verification, password reset and session revocation settings in Neon.
- [ ] Test RLS using two distinct accounts and a privileged test role.
- [ ] Approve retention schedule and deletion/backup process.
- [ ] Complete and sign the full DPIA using GAID Schedule 4, including risk scoring and consultation where appropriate.
- [ ] Have a certified DPO vet the DPIA and determine filing obligations before relevant processing continues where required.

## Conclusion

This worksheet identifies likely risks and screening triggers; it is not a completed or filed DPIA. No claim of NDPC acceptance, certification or approval is made.
