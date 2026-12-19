import { describe, expect, it, vi } from 'vitest';
import { createRateLimit, hasOnlyKeys, isPlainObject, protectApiOrigin } from './security';

function responseMock() {
  const state: { status?: number; body?: unknown; headers: Record<string, string> } = { headers: {} };
  const res: any = {
    setHeader: (key: string, value: string) => { state.headers[key] = value; return res; },
    status: (code: number) => { state.status = code; return res; },
    json: (body: unknown) => { state.body = body; return res; }
  };
  return { res, state };
}

describe('API security helpers', () => {
  it('accepts only plain objects and rejects arrays/null', () => {
    expect(isPlainObject({ safe: true })).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
  });

  it('rejects unexpected schema keys', () => {
    expect(hasOnlyKeys({ prompt: 'hello' }, ['prompt'])).toBe(true);
    expect(hasOnlyKeys({ prompt: 'hello', admin: true }, ['prompt'])).toBe(false);
  });

  it('rejects untrusted browser origins', () => {
    const { res, state } = responseMock();
    const req: any = { get: (name: string) => name === 'origin' ? 'https://attacker.invalid' : undefined, method: 'POST' };
    const next = vi.fn();
    protectApiOrigin(req, res, next);
    expect(state.status).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows the configured first-party origin', () => {
    const { res, state } = responseMock();
    const req: any = { get: (name: string) => name === 'origin' ? 'https://lab.hashee.space' : undefined, method: 'POST' };
    const next = vi.fn();
    protectApiOrigin(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(state.status).toBeUndefined();
  });

  it('uses the shared Redis counter when credentials are configured', async () => {
    const previousUrl = process.env.UPSTASH_REDIS_REST_URL;
    const previousToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    const originalFetch = globalThis.fetch;
    process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example.test';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
    const redisFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const command = JSON.parse(String(init?.body)) as unknown[];
      expect(command[0]).toBe('EVAL');
      return new Response(JSON.stringify({ result: [1, 60_000] }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    });
    globalThis.fetch = redisFetch as typeof fetch;
    try {
      const middleware = createRateLimit({ scope: 'redis-security-test', limit: 2, windowMs: 60_000 });
      const { res, state } = responseMock();
      const next = vi.fn();
      await middleware({ ip: '198.51.100.78', socket: { remoteAddress: '198.51.100.78' } } as any, res, next);
      expect(redisFetch).toHaveBeenCalledOnce();
      expect(next).toHaveBeenCalledOnce();
      expect(state.status).toBeUndefined();
    } finally {
      globalThis.fetch = originalFetch;
      if (previousUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = previousUrl;
      if (previousToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = previousToken;
    }
  });

  it('returns 429 after the configured local request budget', async () => {
    const middleware = createRateLimit({ scope: 'security-test', limit: 2, windowMs: 60_000 });
    const req: any = { ip: '198.51.100.77', socket: { remoteAddress: '198.51.100.77' } };
    for (let i = 0; i < 2; i++) {
      const { res, state } = responseMock();
      const next = vi.fn();
      await middleware(req, res, next);
      expect(next).toHaveBeenCalledOnce();
      expect(state.status).toBeUndefined();
    }
    const { res, state } = responseMock();
    const next = vi.fn();
    await middleware(req, res, next);
    expect(state.status).toBe(429);
    expect(state.headers['Retry-After']).toBeDefined();
    expect(next).not.toHaveBeenCalled();
  });
});
