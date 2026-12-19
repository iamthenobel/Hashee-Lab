interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  BACKEND_ORIGIN: string;
  VITE_NEON_AUTH_URL: string;
  VITE_NEON_DATA_API_URL: string;
  RATE_LIMITER: DurableObjectNamespace;
  EDGE_PROXY_SHARED_SECRET?: string;
}

function publicConfig(env: Env) {
  return {
    VITE_NEON_AUTH_URL: env.VITE_NEON_AUTH_URL,
    VITE_NEON_DATA_API_URL: env.VITE_NEON_DATA_API_URL,
  };
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net https://unpkg.com 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://pubchem.ncbi.nlm.nih.gov; connect-src 'self' https://unpkg.com https://*.neon.tech; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/runtime-config.js") {
      return withSecurityHeaders(new Response(
        `window.__APP_CONFIG__ = ${JSON.stringify(publicConfig(env))};`,
        {
          headers: {
            "Content-Type": "application/javascript; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        },
      ));
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
      const expensive = /^\/api\/(?:chat|reactions\/analyze|spectroscopy\/analyze)/.test(url.pathname);
      const feedback = url.pathname === "/api/beta/feedback";
      const policy = feedback ? { limit: 5, windowMs: 1800000 } : expensive ? { limit: 8, windowMs: 60000 } : { limit: 120, windowMs: 60000 };
      const bucket = feedback ? "beta-feedback" : expensive ? "ai" : "api";
      const limiter = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(ip + ":" + bucket));
      const decision = await limiter.fetch("https://rate-limit.internal/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(policy) });
      if (!decision.ok) return withSecurityHeaders(new Response(JSON.stringify({ message: "Rate limiting is temporarily unavailable." }), { status: 503, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }));
      const limitResult = await decision.json() as { allowed: boolean; retryAfter: number };
      if (!limitResult.allowed) return withSecurityHeaders(new Response(JSON.stringify({ message: "Too many requests. Please retry later." }), { status: 429, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "retry-after": String(limitResult.retryAfter) } }));
      const upstream = new URL(url.pathname + url.search, env.BACKEND_ORIGIN);
      const requestId = request.headers.get("cf-ray") ?? crypto.randomUUID();
      const original = new Request(upstream.toString(), request);
      const headers = new Headers(original.headers);
      headers.delete("x-edge-proxy-secret");
      if (env.EDGE_PROXY_SHARED_SECRET) headers.set("X-Edge-Proxy-Secret", env.EDGE_PROXY_SHARED_SECRET);
      headers.set("X-Request-ID", requestId);
      const upstreamRequest = new Request(original, { headers });
      try {
        const response = await fetch(upstreamRequest, {
          signal: AbortSignal.timeout(30_000),
        });
        const secured = withSecurityHeaders(response);
        const responseHeaders = new Headers(secured.headers);
        responseHeaders.set("X-Request-ID", requestId);
        return new Response(secured.body, {
          status: secured.status,
          statusText: secured.statusText,
          headers: responseHeaders,
        });
      } catch (error) {
        console.error(JSON.stringify({
          level: "error",
          event: "backend_proxy_failure",
          requestId,
          path: url.pathname,
          message: error instanceof Error ? error.message : "Unknown upstream error",
        }));
        return withSecurityHeaders(new Response(
          JSON.stringify({ message: "The API service is temporarily unavailable.", requestId }),
          {
            status: 504,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
              "X-Request-ID": requestId,
            },
          },
        ));
      }
    }

    return withSecurityHeaders(await env.ASSETS.fetch(request));
  },
} satisfies ExportedHandler<Env>;


/** Serialized per-client counters shared across all Worker isolates. */
export class RateLimitDO {
  constructor(private readonly state: DurableObjectState) {}
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    let policy: { limit?: number; windowMs?: number };
    try { policy = await request.json() as { limit?: number; windowMs?: number }; } catch { return new Response("Bad request", { status: 400 }); }
    const limit = Number(policy.limit), windowMs = Number(policy.windowMs);
    if (!Number.isInteger(limit) || limit < 1 || limit > 1000 || !Number.isInteger(windowMs) || windowMs < 1000 || windowMs > 86400000) return new Response("Bad policy", { status: 400 });
    const now = Date.now();
    const result = await this.state.storage.transaction(async tx => {
      const current = await tx.get<{ count: number; expiresAt: number }>("window");
      const active = current && current.expiresAt > now ? current : { count: 0, expiresAt: now + windowMs };
      if (active.count >= limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((active.expiresAt - now) / 1000)) };
      await tx.put("window", { count: active.count + 1, expiresAt: active.expiresAt });
      return { allowed: true, retryAfter: 0 };
    });
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  }
}
