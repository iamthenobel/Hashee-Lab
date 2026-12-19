import { createHash } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

type RateLimitOptions = { scope: string; limit: number; windowMs: number };
type LocalWindow = { count: number; expiresAt: number };
const localWindows = new Map<string, LocalWindow>();
function upstashConfig() {
  return {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN
  };
}
const production = process.env.NODE_ENV === 'production' || process.argv.includes('--production');

const incrementScript = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "return {count, redis.call('PTTL', KEYS[1])}"
].join('; ');

function clientKey(req: Request): string {
  // req.ip is derived from the configured trusted-proxy chain. Never trust
  // arbitrary X-Forwarded-For values unless TRUST_PROXY is configured.
  return req.ip || req.socket.remoteAddress || 'unknown';
}

async function consumeDistributed(key: string, windowMs: number): Promise<{ count: number; ttl: number }> {
  const config = upstashConfig();
  if (!config.url || !config.token) throw new Error('Distributed rate-limit storage is not configured.');
  const endpoint = new URL(config.url);
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) throw new Error('Distributed rate-limit storage must use HTTPS without URL credentials.');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { authorization: `Bearer ${config.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(['EVAL', incrementScript, '1', key, String(windowMs)]),
    signal: AbortSignal.timeout(2500)
  });
  if (!response.ok) throw new Error(`Rate-limit store returned HTTP ${response.status}.`);
  const payload = await response.json() as { result?: unknown; error?: string };
  if (payload.error || !Array.isArray(payload.result) || payload.result.length < 2) throw new Error('Rate-limit store returned an invalid response.');
  const count = Number(payload.result[0]);
  const ttl = Number(payload.result[1]);
  if (!Number.isSafeInteger(count) || !Number.isFinite(ttl)) throw new Error('Rate-limit store returned invalid counters.');
  return { count, ttl };
}

function consumeLocal(key: string, windowMs: number): { count: number; ttl: number } {
  const now = Date.now();
  let entry = localWindows.get(key);
  if (!entry || entry.expiresAt <= now) {
    entry = { count: 0, expiresAt: now + windowMs };
    localWindows.set(key, entry);
  }
  entry.count += 1;
  if (localWindows.size > 20_000) {
    for (const [storedKey, value] of localWindows) if (value.expiresAt <= now) localWindows.delete(storedKey);
    while (localWindows.size > 20_000) {
      const oldest = localWindows.keys().next().value;
      if (!oldest) break;
      localWindows.delete(oldest);
    }
  }
  return { count: entry.count, ttl: Math.max(1, entry.expiresAt - now) };
}

export function createRateLimit(options: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const digest = createHash('sha256').update(clientKey(req)).digest('hex').slice(0, 32);
    const key = `hashee:rate:${options.scope}:${digest}`;
    try {
      const config = upstashConfig();
      if (Boolean(config.url) !== Boolean(config.token)) throw new Error('Both distributed rate-limit credentials must be configured.');
      const state = config.url && config.token
        ? await consumeDistributed(key, options.windowMs)
        : consumeLocal(key, options.windowMs);
      if (state.count > options.limit) {
        res.setHeader('Retry-After', String(Math.max(1, Math.ceil(state.ttl / 1000))));
        return res.status(429).json({ message: 'Too many requests. Please wait before trying again.' });
      }
      return next();
    } catch {
      // A configured shared store failing must not silently downgrade to a
      // process-local limiter in production, since that enables easy bypass.
      const config = upstashConfig();
      if (production && (config.url || config.token)) {
        return res.status(503).json({ message: 'Request protection is temporarily unavailable. Please retry shortly.' });
      }
      const state = consumeLocal(key, options.windowMs);
      if (state.count > options.limit) {
        res.setHeader('Retry-After', String(Math.max(1, Math.ceil(state.ttl / 1000))));
        return res.status(429).json({ message: 'Too many requests. Please wait before trying again.' });
      }
      return next();
    }
  };
}

const defaultOrigins = [
  'https://lab.hashee.space',
  'https://hashee-lab.iamtheboss357286.workers.dev',
  'http://localhost:3000',
  'http://localhost:5173'
];

export function protectApiOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('origin');
  const fetchSite = req.get('sec-fetch-site');
  const configured = (process.env.ALLOWED_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean);
  const allowed = new Set(configured.length ? configured : defaultOrigins);
  if (origin && !allowed.has(origin)) return res.status(403).json({ message: 'Origin is not allowed.' });
  if (!origin && fetchSite === 'cross-site' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return res.status(403).json({ message: 'Cross-site requests are not allowed.' });
  }
  return next();
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
}

export function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}
