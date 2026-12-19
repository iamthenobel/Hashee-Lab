export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/" && url.pathname !== "/health") {
      return new Response("Not found", { status: 404 });
    }

    return new Response(JSON.stringify({
      status: "ok",
      service: "hashee-neon-functions",
      branch: env.NEON_BRANCH ?? "unknown",
      databaseConfigured: Boolean(env.DATABASE_URL),
      authConfigured: Boolean(env.NEON_AUTH_BASE_URL),
      aiGatewayConfigured: Boolean(env.NEON_AI_GATEWAY_BASE_URL)
    }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store"
      }
    });
  }
};
