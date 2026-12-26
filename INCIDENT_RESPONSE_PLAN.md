# Hashee Lab — Personal data breach and security incident response

**Owner:** Platform operator (identity/contact to be completed)  
**Review cadence:** At least annually and after each material incident.  
**Regulatory baseline:** NDPA section 40; GAID Article 33.

## Trigger

Treat suspected unauthorised access, disclosure, alteration, loss, destruction, ransomware, compromised credentials, misdirected exports, exposed API keys, provider breach notices, or accidental publication of personal data as a security incident. Escalate immediately if personal data may be affected.

## Roles

- **Incident lead:** operator or formally delegated security lead.
- **Privacy/DPO lead:** designated DPO or qualified privacy adviser.
- **Technical lead:** backend/Cloudflare/Neon/Render administrator.
- **Communications lead:** authorised person who approves regulator and data-subject notices.
- **Legal adviser:** Nigerian counsel for privilege, legal holds and reporting decisions.

No role or named person is presumed appointed by this document.

## Response sequence

### 1. Detect and record (immediately)
- Open an incident record with unique ID, discovery time (UTC), reporter, affected systems and initial severity.
- Preserve relevant logs and configuration snapshots. Do not place passwords, session tokens, raw chat content or API secrets in the incident register.
- Restrict access to the incident record and evidence.

### 2. Contain
- Revoke/rotate exposed credentials and API keys.
- Disable compromised accounts/sessions using provider-supported controls.
- Block malicious routes/traffic at Cloudflare; preserve evidence before changing configuration where safe.
- Isolate affected services or database roles if required.
- Do not destroy potentially relevant evidence.

### 3. Assess impact
Record data categories, approximate subjects/records, affected regions, time window, likely attacker access, encryption/pseudonymisation, downstream processors, likely consequences and vulnerable subjects (including children).
Determine whether the breach is likely to result in a risk to rights and freedoms. If high risk, prepare immediate clear communications to affected people.

### 4. Regulatory notification
Under NDPA section 40(2), notify the NDPC within **72 hours of becoming aware** of a breach likely to result in a risk to individuals' rights and freedoms. Where feasible include categories and approximate numbers of affected people/records, circumstances, time period, likely consequences, contact point and mitigation. If all facts are not available, submit available information and supplement as permitted/required. GAID Article 33 provides additional content guidance.

### 5. Notify affected people
Where the breach is likely to result in a **high risk**, communicate without undue delay in clear language. Explain what happened, likely consequences, actions taken and practical steps the person can take. Record the notification channel, date, recipients and any exception relied upon.

### 6. Recover and remediate
- Restore clean service and verify integrity.
- Remove attacker access and patch the root cause.
- Test authorization boundaries and monitoring.
- Confirm processor notifications and downstream remediation.
- Do not resume a high-risk processing activity until the responsible lead approves the safeguards.

### 7. Close and learn
Complete root-cause analysis, timeline, notification decisions, evidence references, remediation owners and due dates. Update the RoPA, DPIA, risk register, privacy notice and processor assessment where relevant. Conduct a post-incident review.

## Incident register fields

Incident ID; discovery time; occurrence window; systems; personal data categories; approximate subjects/records; source; risk rating; containment actions; processor notices; NDPC decision and deadline; data-subject notification decision; legal basis for any non-notification; remediation; evidence location; closure date; approver.

## Exercise

Run a tabletop exercise at least annually covering compromised Neon credentials, exposed Render environment variables, Cloudflare misconfiguration, AI provider breach notification and accidental disclosure of a saved conversation. Record outcomes and corrective actions.
