// Neon branch infrastructure for Hashee Lab.
// The app already uses the Neon Data API, so keep it enabled alongside Auth.
export default {
  auth: true,
  dataApi: true,
  aiGateway: true,
  preview: {
    realtime: true
  },
  functions: {
    healthcheck: {
      name: "Hashee Neon health check",
      source: "./functions/healthcheck/index.mjs"
    }
  }
} as const;
