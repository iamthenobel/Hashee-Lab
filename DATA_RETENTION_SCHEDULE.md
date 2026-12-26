# Hashee Lab — Data retention and deletion schedule

**Status:** Proposed schedule for controller/DPO approval. These are operational recommendations, not asserted statutory periods. Do not activate automated purge jobs until the controller approves the periods and legal holds.

| Record | Proposed period | End-of-period action | Exceptions / dependencies |
|---|---|---|---|
| Authentication account and core identity | While account is active; delete/anonymise after verified deletion request and necessary closure checks | Delete via Managed Better Auth-supported account deletion, then cascade app data | Preserve only narrowly required records under identified legal obligation or claims defence |
| User profile | While account active; delete with account or on verified erasure request | Delete row | Legal hold must be documented and limited |
| Workspace settings | While account active | Delete row with account | None normally |
| Saved conversations/messages | Until user deletes conversation or account | Delete conversation and cascaded messages | User may need export before deletion; do not retain content for analytics |
| AI prompts, images and extracted document text | Process transiently; do not persist as a permanent file library | Release from memory after request completion; verify provider-side retention separately | Provider logs/abuse monitoring may have separate documented retention |
| Analytics process-memory events | Current bounded process memory only; recommend max 30 days if made durable in future | Aggregate or delete; never retain raw IDs | Existing aggregates are not individually attributable |
| Security/rate-limit data | Set a short period proportionate to abuse detection; recommend 30 days for detailed event records pending LIA | Delete or aggregate | Preserve narrowly scoped incident evidence under legal hold |
| Marketing consent evidence | While active and for a justified suppression/evidence period after withdrawal | Keep minimal evidence needed to honour opt-out; delete unrelated profile data | Counsel to determine lawful period |
| Privacy request metadata | Recommend 24 months after closure, subject to legal review | Delete request details; retain minimal audit proof only if justified | Identity documents must not be retained unless strictly necessary |
| Security incident records | Recommend 24 months after closure, subject to risk/legal advice | Review and delete/anonymise | Litigation, investigation or statutory reporting hold |
| Beta feedback | Recommend 180 days after resolution or end of beta | Delete or anonymise | Avoid collecting personal/sensitive data in feedback |
| Backups | Provider-native rolling lifecycle; exact period to be confirmed | Expire automatically; ensure restored backups replay deletion tombstones where feasible | Deletion may persist in immutable backups until scheduled expiry; access tightly restricted |

## Deletion workflow

1. Authenticate the requester; verify identity proportionately without collecting excessive ID documents.
2. Identify the account and associated records using the authenticated user ID.
3. Check for a specific legal obligation, active dispute, security investigation or other lawful exception. Record the precise category and rationale; do not use a generic hold.
4. Export data first if requested.
5. Disable or schedule account access termination; revoke sessions using supported auth-provider functionality.
6. Delete/anonymise app rows and objects, then request deletion from relevant processors where contractually available.
7. Record completion, outstanding backup expiry and any retained legal record.
8. Notify the requester of completion or the specific lawful reason for refusal/partial retention.
9. Ensure analytics identifiers are not used to reconstruct deleted identity.

## Implementation guardrail

The application must not claim that an account is deleted merely because a deletion request was submitted. Until Managed Better Auth account deletion and provider-side deletion are implemented and tested, the UI must describe the operation as a request pending verification and processing.
