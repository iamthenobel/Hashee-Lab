# Hashee Lab — Data subject request handling procedure

## Intake

Accept requests through the authenticated privacy centre or a verified privacy contact channel published by the operator. Requests submitted in the app are stored in public.privacy_requests and are visible only to the authenticated account owner. The current implementation creates a pending request; it does not itself execute erasure or change the request status.

## Verification

- Verify account ownership using the authenticated session and proportionate additional checks only where needed.
- Do not request passwords, full payment details or unnecessary identity documents.
- For an agent/guardian request, verify authority and the data subject's age/capacity as applicable.
- Record request reference, type, date, scope and identity-verification outcome.

## Triage

Classify as access, rectification, erasure, restriction, objection, portability, consent withdrawal or other. Determine whether the request concerns app data, authentication-provider records, AI-provider records, operational logs or backups. Consult the DPO/legal adviser for exemptions, third-party rights, legal claims and statutory retention.

## Fulfilment

- **Access/portability:** use the self-service JSON export; verify it covers all requested records and provide supplementary records through a secure channel where necessary.
- **Rectification:** user can edit profile fields in /profile; authentication email changes require a supported Neon Auth flow or verified manual support process.
- **Erasure:** verify, check a specific lawful retention exception, revoke sessions, delete application data, delete the Neon Auth account through a supported administrative API, and send processor deletion instructions where available. Confirm cascade effects and backup expiry. Never claim completion before every relevant system has been addressed or exceptions disclosed.
- **Restriction/objection:** stop the affected processing where required and preserve only permitted storage.
- **Consent withdrawal:** update the local preference and append a consent event; stop future consent-based processing. Withdrawal does not invalidate prior lawful processing.
- **Marketing opt-out:** update the profile flag and any downstream suppression list; do not continue sending direct marketing.

## Communication and closure

Acknowledge promptly, track the applicable statutory response deadline, explain outcome in plain language, and provide reasons and complaint rights for a refusal or partial response. Close the request only when the outcome is verified. Record the responsible reviewer, dates, systems queried, actions, exceptions and proof of processor instructions.

## Account deletion technical limitation

The current application supports authenticated deletion-request intake, not automatic deletion of the Managed Better Auth user. Neon Auth deletion must use a supported privileged admin operation; never expose Neon API keys or privileged credentials in the browser. A maintainer must process the request until a server-side, strongly authenticated deletion service is designed and tested.
