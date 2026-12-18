interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const BACKEND_ORIGIN = "https://hashee-lab.onrender.com";

const PUBLIC_CONFIG = {
  VITE_NEON_AUTH_URL:
    "https://ep-young-block-bf7rc35d.neonauth.c-5.us-west-2.aws.neon.tech/neondb/auth",
  VITE_NEON_DATA_API_URL:
    "https://ep-young-block-bf7rc35d.apirest.c-5.us-west-2.aws.neon.tech/neondb/rest/v1",
};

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
        `window.__APP_CONFIG__ = ${JSON.stringify(PUBLIC_CONFIG)};`,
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
      const upstream = new URL(url.pathname + url.search, BACKEND_ORIGIN);
      const upstreamRequest = new Request(upstream.toString(), request);
      const response = await fetch(upstreamRequest);
      return withSecurityHeaders(response);
    }

    return withSecurityHeaders(await env.ASSETS.fetch(request));
  },
} satisfies ExportedHandler<Env>;
