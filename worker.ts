interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  BACKEND_ORIGIN: string;
  VITE_NEON_AUTH_URL: string;
  VITE_NEON_DATA_API_URL: string;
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
      return new Response(
        `window.__APP_CONFIG__ = ${JSON.stringify(publicConfig(env))};`,
        {
          headers: {
            "Content-Type": "application/javascript; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const upstream = new URL(url.pathname + url.search, env.BACKEND_ORIGIN);
      const requestId = request.headers.get("cf-ray") ?? crypto.randomUUID();
      const original = new Request(upstream.toString(), request);
      const headers = new Headers(original.headers);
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
