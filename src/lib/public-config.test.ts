import { describe, expect, it } from 'vitest';
import { resolvePublicConfig } from './public-config';

describe('public runtime configuration', () => {
  it('uses build-time values when they are present', () => {
    expect(resolvePublicConfig(
      { VITE_NEON_AUTH_URL: 'https://build.example/auth', VITE_NEON_DATA_API_URL: 'https://build.example/data' },
      { VITE_NEON_AUTH_URL: 'https://runtime.example/auth', VITE_NEON_DATA_API_URL: 'https://runtime.example/data' }
    )).toEqual({
      neonAuthUrl: 'https://build.example/auth',
      neonDataApiUrl: 'https://build.example/data'
    });
  });

  it('falls back to values supplied by runtime-config.js on Netlify', () => {
    expect(resolvePublicConfig({}, {
      VITE_NEON_AUTH_URL: 'https://runtime.example/auth',
      VITE_NEON_DATA_API_URL: 'https://runtime.example/data'
    })).toEqual({
      neonAuthUrl: 'https://runtime.example/auth',
      neonDataApiUrl: 'https://runtime.example/data'
    });
  });

  it('returns empty values when neither source is configured', () => {
    expect(resolvePublicConfig()).toEqual({ neonAuthUrl: '', neonDataApiUrl: '' });
  });
});
