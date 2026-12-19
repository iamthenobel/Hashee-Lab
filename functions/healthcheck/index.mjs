export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ai-gateway") {
      if (!env.NEON_AI_GATEWAY_BASE_URL || !env.NEON_AI_GATEWAY_TOKEN) {
        return Response.json({ status: "not_configured" }, { status: 503 });
      }
      try {
        const response = await fetch(`${env.NEON_AI_GATEWAY_BASE_URL.replace(/\/$/, "")}/v1/models`, {
          headers: { authorization: `Bearer ${env.NEON_AI_GATEWAY_TOKEN}`, accept: "application/json" }
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          return Response.json({ status: "unavailable", upstreamStatus: response.status }, { status: 502 });
        }
        const models = Array.isArray(payload?.data) ? payload.data : [];
        return Response.json({
          status: "ok",
          modelCount: models.length,
          enabledModelCount: models.filter((model) => model?.enabled === true).length
        }, { headers: { "cache-control": "no-store" } });
      } catch {
        return Response.json({ status: "unavailable" }, { status: 502 });
      }
    }

    if (url.pathname !== "/" && url.pathname !== "/health") {
      return new Response("Not found", { status: 404 });
    }

    return Response.json({
      status: "ok",
      service: "hashee-neon-functions",
      branch: env.NEON_BRANCH ?? "unknown",
      databaseConfigured: Boolean(env.DATABASE_URL),
      authConfigured: Boolean(env.NEON_AUTH_BASE_URL),
      aiGatewayConfigured: Boolean(env.NEON_AI_GATEWAY_BASE_URL && env.NEON_AI_GATEWAY_TOKEN)
    }, { headers: { "cache-control": "no-store" } });
  }
};
