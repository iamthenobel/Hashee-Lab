# Cloudflare security policy for Hashee Lab

The Worker now applies Durable Object-backed distributed rate limits. Configure the following Cloudflare dashboard controls as an additional layer; dashboard policies are not provisioned by this repository manifest.

## WAF and bot controls

- Enable Cloudflare Managed Ruleset and OWASP Core Ruleset. Begin in log/simulate mode, tune false positives, then block.
- Enable Bot Fight Mode or the available Bot Management product for the application hostname.
- Challenge or block clearly automated traffic to interactive endpoints. Avoid challenges on static assets and legitimate browser preflights.
- Block unexpected HTTP methods on /api/*; allow only GET, HEAD and POST where the application requires them.
- Apply an edge request-body size limit consistent with the 9 MB backend JSON cap.
- Restrict Render origin ingress to Cloudflare where supported, and retain the backend shared-secret check.

## Suggested custom rules

Review in log mode before enforcement and replace the hostname if the application hostname changes.

1. Block unsupported methods on API paths:
   (http.host eq "lab.hashee.space" and starts_with(http.request.uri.path, "/api/") and not http.request.method in {"GET" "HEAD" "POST"})
2. If Bot Management is licensed, challenge requests to costly AI routes with a low bot score (for example, score below 30). Exempt verified good bots and review false positives before enforcement; the bot-score field is not available on every Cloudflare plan.

## Rate-limit policy

The Worker Durable Object applies:
- General API: 120 requests per client IP per 60 seconds.
- AI chat/title/image/document, reaction analysis and spectroscopy: 8 requests per client IP per 60 seconds.
- Beta feedback: 5 requests per client IP per 30 minutes.

Add a dashboard rate-limit rule for /api/* as a second edge layer, especially if another route can reach the origin. An initial 180 requests per IP per minute is a starting point to tune against observed traffic. Add stricter thresholds for costly AI routes. IP limits are not authentication.

## Operations

Review WAF events, Worker exceptions, 429/503 rates and AI provider spend daily during beta. Never log request bodies, authorization headers, uploaded content or API keys.