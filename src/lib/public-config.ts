type PublicConfig = {
  VITE_NEON_AUTH_URL?: string;
  VITE_NEON_DATA_API_URL?: string;
};

declare global {
  interface Window {
    __APP_CONFIG__?: PublicConfig;
  }
}

export function resolvePublicConfig(
  buildConfig: PublicConfig = {},
  runtimeConfig: PublicConfig = {}
) {
  return {
    neonAuthUrl: buildConfig.VITE_NEON_AUTH_URL || runtimeConfig.VITE_NEON_AUTH_URL || '',
    neonDataApiUrl: buildConfig.VITE_NEON_DATA_API_URL || runtimeConfig.VITE_NEON_DATA_API_URL || ''
  };
}

const buildConfig = (import.meta as ImportMeta & { env?: PublicConfig }).env ?? {};
const runtimeConfig = typeof window === 'undefined' ? {} : window.__APP_CONFIG__ ?? {};

export const publicConfig = resolvePublicConfig(buildConfig, runtimeConfig);
