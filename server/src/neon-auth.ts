import { createPublicKey, verify as verifySignature } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

type NeonJwk = { kid?: string; kty?: string; crv?: string; x?: string };
type NeonClaims = { sub?: string; role?: string; iss?: string; exp?: number; nbf?: number; iat?: number };
type JwksPayload = { keys?: NeonJwk[] };

let cachedKeys: NeonJwk[] = [];
let keysExpiresAt = 0;
let pendingKeys: Promise<NeonJwk[]> | undefined;

class JwksUnavailableError extends Error {}

function authSettings() {
  const base = process.env.NEON_AUTH_BASE_URL ?? process.env.VITE_NEON_AUTH_URL;
  const issuer = process.env.NEON_AUTH_ISSUER ?? base;
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL ?? (base ? `${base.replace(/\/$/, '')}/.well-known/jwks.json` : undefined);
  if (!base || !issuer || !jwksUrl) throw new JwksUnavailableError('Neon Auth verification is not configured.');
  const issuerUrl = new URL(issuer);
  const jwks = new URL(jwksUrl);
  if (issuerUrl.protocol !== 'https:' || jwks.protocol !== 'https:' || issuerUrl.username || issuerUrl.password || jwks.username || jwks.password) {
    throw new JwksUnavailableError('Neon Auth verification endpoints must use HTTPS.');
  }
  return { issuer: issuer.replace(/\/$/, ''), jwksUrl: jwks.toString() };
}

async function loadJwks(force = false): Promise<NeonJwk[]> {
  if (!force && cachedKeys.length && keysExpiresAt > Date.now()) return cachedKeys;
  if (pendingKeys) return pendingKeys;
  pendingKeys = (async () => {
    const { jwksUrl } = authSettings();
    const response = await fetch(jwksUrl, { signal: AbortSignal.timeout(4000), redirect: 'error', headers: { accept: 'application/json' } });
    if (!response.ok) throw new JwksUnavailableError('Neon Auth signing keys could not be retrieved.');
    const raw = await response.text();
    if (raw.length > 64_000) throw new JwksUnavailableError('Neon Auth signing-key response is too large.');
    let payload: JwksPayload;
    try { payload = JSON.parse(raw) as JwksPayload; } catch { throw new JwksUnavailableError('Neon Auth signing-key response is invalid.'); }
    if (!Array.isArray(payload.keys) || payload.keys.length < 1 || payload.keys.length > 20) throw new JwksUnavailableError('Neon Auth returned no usable signing keys.');
    cachedKeys = payload.keys.filter(key => key.kty === 'OKP' && key.crv === 'Ed25519' && typeof key.kid === 'string' && typeof key.x === 'string');
    if (!cachedKeys.length) throw new JwksUnavailableError('Neon Auth returned no supported Ed25519 signing keys.');
    keysExpiresAt = Date.now() + 60 * 60 * 1000;
    return cachedKeys;
  })().finally(() => { pendingKeys = undefined; });
  return pendingKeys;
}

function decodePart<T>(part: string): T {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error('Malformed token segment.');
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as T;
}

export async function verifyNeonAccessToken(token: string): Promise<{ userId: string }> {
  if (token.length > 8192) throw new Error('Token is too large.');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token.');
  const header = decodePart<{ alg?: string; kid?: string }>(parts[0]);
  const claims = decodePart<NeonClaims>(parts[1]);
  if (header.alg !== 'EdDSA' || typeof header.kid !== 'string') throw new Error('Unsupported token algorithm.');
  const { issuer } = authSettings();
  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== issuer || claims.role !== 'authenticated' || typeof claims.sub !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(claims.sub) ||
      typeof claims.exp !== 'number' || claims.exp <= now ||
      (typeof claims.nbf === 'number' && claims.nbf > now + 30) ||
      (typeof claims.iat === 'number' && claims.iat > now + 60)) {
    throw new Error('Token claims are invalid or expired.');
  }
  let keys = await loadJwks();
  let jwk = keys.find(key => key.kid === header.kid);
  if (!jwk) {
    keys = await loadJwks(true);
    jwk = keys.find(key => key.kid === header.kid);
  }
  if (!jwk) throw new Error('Token signing key is not recognized.');
  const publicKey = createPublicKey({ key: jwk as import('node:crypto').JsonWebKey, format: 'jwk' });
  const valid = verifySignature(null, Buffer.from(`${parts[0]}.${parts[1]}`), publicKey, Buffer.from(parts[2], 'base64url'));
  if (!valid) throw new Error('Token signature is invalid.');
  return { userId: claims.sub };
}

declare global {
  namespace Express {
    interface Request { authUserId?: string }
  }
}

export async function requireNeonAuth(req: Request, res: Response, next: NextFunction) {
  const authorization = req.get('authorization') ?? '';
  const match = authorization.match(/^Bearer\s+([A-Za-z0-9._-]+)$/i);
  if (!match) return res.status(401).json({ message: 'Sign in to use this AI service.' });
  try {
    const identity = await verifyNeonAccessToken(match[1]);
    req.authUserId = identity.userId;
    return next();
  } catch (error) {
    if (error instanceof JwksUnavailableError) return res.status(503).json({ message: 'Authentication verification is temporarily unavailable.' });
    return res.status(401).json({ message: 'Your session is invalid or expired. Sign in again.' });
  }
}
