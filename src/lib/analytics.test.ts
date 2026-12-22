import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasAnalyticsConsent, setAnalyticsConsent, trackEvent } from './analytics';

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, String(value)); }
  removeItem(key: string) { this.values.delete(key); }
  clear() { this.values.clear(); }
}

describe('first-party analytics consent', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
    vi.stubGlobal('sessionStorage', new MemoryStorage());
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not send events before affirmative consent', () => {
    trackEvent('page_view', '/periodic-table');
    expect(fetch).not.toHaveBeenCalled();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it('does not treat a legacy analytics flag as consent to the new notice', () => {
    localStorage.setItem('hashee.analytics.consent', 'granted');
    trackEvent('page_view', '/periodic-table');
    expect(fetch).not.toHaveBeenCalled();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it('sends only the allowlisted pseudonymous event payload after opt-in', () => {
    setAnalyticsConsent(true);
    trackEvent('tool_open', '/periodic-table');

    expect(fetch).toHaveBeenCalledTimes(1);
    const [, request] = vi.mocked(fetch).mock.calls[0];
    const payload = JSON.parse(String(request?.body));
    expect(Object.keys(payload).sort()).toEqual(['clientId', 'event', 'occurredAt', 'route', 'sessionId']);
    expect(payload).toMatchObject({ event: 'tool_open', route: '/periodic-table' });
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('userId');
    expect(payload).not.toHaveProperty('prompt');
  });

  it('stops future collection and clears pseudonymous identifiers on withdrawal', () => {
    setAnalyticsConsent(true);
    trackEvent('page_view', '/periodic-table');
    setAnalyticsConsent(false);
    trackEvent('page_view', '/periodic-table');

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(hasAnalyticsConsent()).toBe(false);
    expect(localStorage.getItem('hashee.analytics.id')).toBeNull();
    expect(sessionStorage.getItem('hashee.analytics.session')).toBeNull();
  });
});
