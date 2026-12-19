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
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("X-DNS-Prefetch-Control", "off");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");
  headers.set("X-XSS-Protection", "0");
  headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net https://unpkg.com 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://pubchem.ncbi.nlm.nih.gov; connect-src 'self' https://unpkg.com https://ep-young-block-bf7rc35d.neonauth.c-5.us-west-2.aws.neon.tech https://ep-young-block-bf7rc35d.apirest.c-5.us-west-2.aws.neon.tech; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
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
      if (!["GET", "HEAD", "POST"].includes(request.method)) return withSecurityHeaders(new Response("Method not allowed", { status: 405, headers: { "Allow": "GET, HEAD, POST", "Cache-Control": "no-store" } }));
      const declaredLength = Number(request.headers.get("content-length") ?? 0);
      if (declaredLength > 11 * 1024 * 1024) return withSecurityHeaders(new Response("Request body too large", { status: 413, headers: { "Cache-Control": "no-store" } }));
      const upstream = new URL(url.pathname + url.search, BACKEND_ORIGIN);
      const upstreamRequest = new Request(upstream.toString(), request);
      const response = await fetch(upstreamRequest);
      const secured = withSecurityHeaders(response);
      const headers = new Headers(secured.headers);
      headers.set("Cache-Control", "no-store");
      return new Response(secured.body, { status: secured.status, statusText: secured.statusText, headers });
    }

    return withSecurityHeaders(await env.ASSETS.fetch(request));
  },
} satisfies ExportedHandler<Env>;
