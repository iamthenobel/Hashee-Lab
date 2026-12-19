import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { generateKeyPairSync, sign } from 'node:crypto';

const issuer = 'https://auth.example.test/neondb/auth';
const userId = '6f9619ff-8b86-4111-b42d-00cf4fc964ff';
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const publicJwk = publicKey.export({ format: 'jwk' });
const jwk = { ...publicJwk, kid: 'test-key', alg: 'EdDSA', use: 'sig' };

function token(claimOverrides: Record<string, unknown> = {}, tamper = false) {
  const header = Buffer.from(JSON.stringify({ alg: 'EdDSA', kid: 'test-key', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: userId,
    role: 'authenticated',
    iss: issuer,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300,
    ...claimOverrides
  })).toString('base64url');
  const signingInput = `${header}.${payload}`;
  const signature = sign(null, Buffer.from(signingInput), privateKey).toString('base64url');
  return `${signingInput}.${tamper ? Buffer.from('invalid').toString('base64url') : signature}`;
}

describe('Neon Auth JWT verification', () => {
  let verifyNeonAccessToken: (value: string) => Promise<{ userId: string }>;
  let requireNeonAuth: (req: any, res: any, next: any) => Promise<unknown>;
  const originalFetch = globalThis.fetch;
  const previous = {
    base: process.env.NEON_AUTH_BASE_URL,
    issuer: process.env.NEON_AUTH_ISSUER,
    jwks: process.env.NEON_AUTH_JWKS_URL
  };

  beforeAll(async () => {
    process.env.NEON_AUTH_BASE_URL = issuer;
    process.env.NEON_AUTH_ISSUER = issuer;
    process.env.NEON_AUTH_JWKS_URL = `${issuer}/.well-known/jwks.json`;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ keys: [jwk] }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    })) as typeof fetch;
    ({ verifyNeonAccessToken, requireNeonAuth } = await import('./neon-auth'));
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
    if (previous.base === undefined) delete process.env.NEON_AUTH_BASE_URL; else process.env.NEON_AUTH_BASE_URL = previous.base;
    if (previous.issuer === undefined) delete process.env.NEON_AUTH_ISSUER; else process.env.NEON_AUTH_ISSUER = previous.issuer;
    if (previous.jwks === undefined) delete process.env.NEON_AUTH_JWKS_URL; else process.env.NEON_AUTH_JWKS_URL = previous.jwks;
  });

  it('rejects requests without a bearer token', async () => {
    const state: { status?: number; body?: unknown } = {};
    const res: any = {
      status: (code: number) => { state.status = code; return res; },
      json: (body: unknown) => { state.body = body; return res; }
    };
    const next = vi.fn();
    await requireNeonAuth({ get: () => undefined } as any, res, next);
    expect(state.status).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts a valid Ed25519 Neon JWT and returns its subject', async () => {
    await expect(verifyNeonAccessToken(token())).resolves.toEqual({ userId });
  });

  it('rejects invalid signatures', async () => {
    await expect(verifyNeonAccessToken(token({}, true))).rejects.toThrow();
  });

  it('rejects expired tokens and non-authenticated roles', async () => {
    await expect(verifyNeonAccessToken(token({ exp: Math.floor(Date.now() / 1000) - 1 }))).rejects.toThrow();
    await expect(verifyNeonAccessToken(token({ role: 'anonymous' }))).rejects.toThrow();
  });

  it('rejects tokens with the wrong issuer', async () => {
    await expect(verifyNeonAccessToken(token({ iss: 'https://attacker.invalid' }))).rejects.toThrow();
  });
});
