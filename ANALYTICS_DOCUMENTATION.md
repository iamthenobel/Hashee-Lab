# Product analytics and operational monitoring

## Architecture and current scope

Phase 6 adds a first-party, consent-gated event collector and a protected operational/product dashboard. The browser sends a small allowlisted event envelope to `POST /api/analytics/events`; the API aggregates events and request telemetry in bounded process memory. The dashboard reads `GET /api/analytics/summary`, protected by a bearer token configured as `ANALYTICS_ADMIN_TOKEN`.

**Important deployment requirement:** configure a high-entropy `ANALYTICS_ADMIN_TOKEN` in the Render service environment before exposing the analytics dashboard. Without it, the summary endpoint intentionally returns 503. Do not put this token in Vite variables, source control, browser runtime config, or public build artifacts.

The current collector is intentionally first-party and has no third-party analytics SDK, advertising pixel, cookie banner vendor, or external event forwarding. Aggregates are process-local and reset on restart/deploy; they are not durable, cross-instance, or suitable as audited business records. Add a durable privacy-reviewed store before using this for long-term retention, cohort analysis, or revenue attribution.

## Consent and privacy

- Collection is **off by default**. Events are sent only after a user explicitly enables analytics in Settings.
- The consent choice is stored locally as `hashee.analytics.consent`; it is not inferred from authentication.
- The browser creates a random pseudonymous client ID and session ID only after opt-in. The API hashes the client ID before aggregation and stores no raw identifier.
- Event schemas accept only a fixed event name, an allowlisted route, opaque random identifiers and an ISO timestamp. No event properties, search terms, formulas, compound names, equation strings, uploaded file names, document contents, email addresses, account IDs, IP addresses, passwords, API keys or auth tokens are accepted or stored.
- Referrer is not collected. Query strings and fragments are not included in route dimensions.
- Revoking consent stops future client transmission and removes local pseudonymous identifiers. Previously aggregated counts cannot be attributed to or removed for an individual.
- Product events are not a substitute for user research and do not record individual clickstreams.

## Event catalogue

| Event | Meaning | Trigger |
|---|---|---|
| `page_view` | A consented route view | Client route transition |
| `tool_open` | A non-home application tool route opened | Client route transition |
| `calculation_completed` | A calculation completed successfully | Call `trackCalculation(true, route)` from the calculation success branch |
| `calculation_failed` | A calculation failed | Call `trackCalculation(false, route)` from the calculation error branch |
| `user_registered` | Registration succeeded | Call `trackEvent('user_registered')` after confirmed sign-up |
| `returning_user` | A later route view in a browser session with an earlier view | Client session tracker |
| `document_export` | A user initiated a document export | Call `trackExport(route)` after successful export |
| `feature_engagement` | A meaningful feature interaction | Call `trackFeature(route)` from the feature completion handler |

The exported helpers in `src/lib/analytics.ts` intentionally accept no arbitrary event properties. A fetch observer records HTTP outcomes for the allowlisted server-backed formula, reaction-balance, reaction-analysis and spectroscopy-analysis endpoints, plus successful generated-document exports. It inspects only URL path and response status; it never reads request or response bodies. Local-only calculations and browser-generated exports still require explicit verified call-site instrumentation; feature engagement helper calls should be added only for meaningful completed interactions.

## Metrics and interpretation

- **Acquisition:** not yet implemented. No referrer, campaign parameter, landing attribution or IP geolocation is collected. A privacy review and explicit consent scope are required before adding campaign dimensions.
- **Activation:** define as a first successful core calculation or completed tool workflow. This requires instrumenting the relevant success handlers; page views alone are not activation.
- **Retention:** returning-user events are a session-level indicator only. Durable daily/weekly cohort retention is unavailable with process-memory aggregation.
- **Conversion:** account registration events are not yet wired into every auth provider flow; no purchase/subscription conversion exists in this release.
- **Feature adoption:** count `tool_open` and `feature_engagement` events by allowlisted route.
- **Session engagement:** distinct pseudonymous session count and event counts; no dwell-time tracking.
- **Journey drop-off:** cannot be reliably computed until key workflow start/success/failure steps are instrumented and stored durably.
- **Operational:** API request volume, 4xx/5xx counts, average and p95 response time by normalized route; PubChem status, process uptime and cache size.

## Operational telemetry

The existing HTTP middleware logs request method, normalized path, status, request ID and duration. The analytics summary maintains bounded in-memory counters from the same middleware. The API also exposes `/api/health/live` and `/api/health/ready`; readiness probes Neon Data API reachability, not SQL execution or query latency. AI endpoint failures are visible as API error counts/log events; provider-specific success rates, token usage and latency are not separately persisted in this phase.

Never log request bodies, authorization headers, cookies, query parameter values, user prompts, uploaded documents or provider credentials. External dependency uptime beyond PubChem/Neon reachability needs dedicated probes and alerting.

## Dashboard setup

1. Set `ANALYTICS_ADMIN_TOKEN` to a long random secret in Render's service environment.
2. Deploy the API change.
3. Open `/analytics` in Hashee Lab and enter the token. It is held in component memory only.
4. Enable analytics explicitly in Settings on test browsers if product event collection is desired.
5. Confirm that no events appear until consent is granted and that revoking consent stops subsequent events.

## Configuration and retention

- `ANALYTICS_ADMIN_TOKEN`: required to unlock the summary endpoint. Server-only secret.
- Consent key: `hashee.analytics.consent`, values `granted` or `denied`.
- Client and session IDs: random local identifiers, created only after consent.
- Server aggregation: bounded to the latest 50,000 events and a bounded request sample; process memory only.
- No external analytics provider or third-party tracking script is loaded.

## Next steps before production-grade analytics

1. Add route-level calculation, export and registration success/failure calls at verified call sites.
2. Choose a durable store and retention schedule; define deletion, access control, backup and data residency requirements.
3. Implement consent UX appropriate to applicable privacy law and update the Privacy Policy before enabling collection in production.
4. Add alerting and external uptime checks for Render, Neon, PubChem and configured AI providers.
5. Add SQL transaction timing if database query latency is needed; readiness reachability is not a substitute.
6. Add automated privacy tests for schema allowlisting, consent gating, identifier hashing and admin authorization.
