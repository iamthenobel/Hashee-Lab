# Hashee Lab Beta — User Feedback Guide

## Categories

- **Bug report:** a feature fails, crashes, errors, or behaves inconsistently.
- **Feature request:** a missing capability or improvement.
- **Usability problem:** confusing wording, navigation, inaccessible controls, or unclear results.
- **Scientific calculation concern:** a formula, unit, numerical result, assumption, interpretation, or chemical statement appears incorrect.
- **General suggestion:** another actionable improvement.

## Submit a useful report

Open **Beta Feedback** in the staging application. Provide a concise title, what happened, and reproducible steps. Add expected and actual results where relevant. For scientific concerns include the synthetic input, units, expected calculation, observed result, assumptions, and an authoritative reference if available.

Use synthetic examples. Include enough information to reproduce the issue without sharing real research or personal data.

## Severity guide

- **Critical:** security/privacy exposure, data loss/corruption, staging touching production, or potentially dangerous scientific output.
- **High:** core feature unusable, authentication blocked, or major reproducible scientific discrepancy.
- **Medium:** partial feature failure with a reasonable workaround.
- **Low:** cosmetic defect or minor inconvenience.

Choose perceived impact in the form. The team assigns final severity after triage. If unsure, report it.

## Privacy and safe reporting

Never submit passwords, access tokens, API keys, recovery codes, personal identifiers, patient data, unpublished/confidential research, private conversation transcripts, or proprietary files. The form accepts no file uploads or contact details. Free-text fields are not automatically scanned or redacted, so any identifying or confidential text entered may be stored; the warning is a user instruction, not a technical filter. It stores the selected category/severity, summary, description, optional reproduction fields, page path without query parameters, and beta build label. The server rate-limits submissions and does not store the submitter IP address in the feedback table.

Reports are visible to authorized project maintainers through the staging Neon database. Do not assume a report is anonymous if your description identifies you. If you accidentally disclose a secret or sensitive data, notify the project contact immediately; do not repost it.

## What happens next

Reports enter **New**, then are triaged, assigned, investigated, fixed or documented, and retested. Outcomes include Resolved, Duplicate, or Won't fix with rationale. Similar reports are grouped to identify recurring problems. The feedback form does not collect an email address and does not promise an individual response; use the agreed beta communication channel for follow-up.

## Before reporting a scientific issue

Check units and assumptions. Distinguish a numerical discrepancy from a convention, rounding choice, model limitation, or unsupported chemistry. Do not use an AI answer as the sole reference. Cite an appropriate textbook, primary source, IUPAC/NIST source, or other authority when possible.
