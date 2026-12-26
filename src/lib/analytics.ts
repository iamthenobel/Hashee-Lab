export type AnalyticsEventName =
  | 'page_view' | 'tool_open' | 'calculation_completed' | 'calculation_failed'
  | 'user_registered' | 'returning_user' | 'document_export' | 'feature_engagement';

const CONSENT_KEY = 'hashee.analytics.consent';
const CONSENT_NOTICE_KEY = 'hashee.cookie.notice.2026-12-22';
const CLIENT_ID_KEY = 'hashee.analytics.id';
const SESSION_KEY = 'hashee.analytics.session';
const LAST_SEEN_KEY = 'hashee.analytics.last_seen';
const ALLOWED_ROUTES = new Set([
  '/', '/periodic-table', '/compounds', '/visualizer', '/formula',
  '/analytical-calculator', '/symmetry', '/spectroscopy', '/thermodynamics',
  '/ai-chat', '/reactions', '/documentation', '/profile', '/settings',
  '/privacy', '/terms'
]);

function storageGet(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function storageSet(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ } }
function pseudonymousId(): string {
  let id = storageGet(CLIENT_ID_KEY);
  if (!id) {
    id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
    storageSet(CLIENT_ID_KEY, id);
  }
  return id;
}
export function hasAnalyticsConsent(): boolean {
  return storageGet(CONSENT_KEY) === 'granted' && storageGet(CONSENT_NOTICE_KEY) === 'saved';
}
export function setAnalyticsConsent(granted: boolean) {
  storageSet(CONSENT_KEY, granted ? 'granted' : 'denied');
  storageSet(CONSENT_NOTICE_KEY, 'saved');
  if (!granted) {
    try { localStorage.removeItem(CLIENT_ID_KEY); localStorage.removeItem(LAST_SEEN_KEY); sessionStorage.removeItem(SESSION_KEY); } catch { /* Ignore unavailable storage. */ }
    return;
  }
  pseudonymousId();
}
export function trackEvent(event: AnalyticsEventName, route?: string) {
  if (!hasAnalyticsConsent()) return;
  const safeRoute = route ? (ALLOWED_ROUTES.has(route) ? route : undefined) : '/';
  if (!safeRoute) return;
  let session: string | null = null;
  try { session = sessionStorage.getItem(SESSION_KEY); } catch { /* Session storage is optional. */ }
  if (!session) {
    session = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
    try { sessionStorage.setItem(SESSION_KEY, session); } catch { /* Session storage is optional. */ }
  }
  const payload = { event, route: safeRoute, clientId: pseudonymousId(), sessionId: session, occurredAt: new Date().toISOString() };
  try {
    void fetch('/api/analytics/events', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), keepalive: true, credentials: 'same-origin'
    }).catch(() => undefined);
  } catch { /* Analytics must never interrupt product workflows. */ }
}
export function trackCalculation(success: boolean, route: string) {
  trackEvent(success ? 'calculation_completed' : 'calculation_failed', route);
}
export function trackExport(route: string) { trackEvent('document_export', route); }
export function trackFeature(route: string) { trackEvent('feature_engagement', route); }

/**
 * Observe outcomes for a small allowlist of server-backed calculations/exports.
 * Only URL paths and HTTP success state are inspected; request/response bodies
 * and headers are never read or retained.
 */
export function installAnalyticsFetchInstrumentation() {
  if (typeof window === 'undefined' || window.fetch.toString().includes('hasheeAnalyticsFetch')) return;
  const originalFetch = window.fetch.bind(window);
  const calculationRoutes: Record<string, string> = {
    '/api/formula': '/formula',
    '/api/reactions/balance': '/reactions',
    '/api/reactions/analyze': '/reactions',
    '/api/spectroscopy/analyze': '/spectroscopy'
  };
  const instrumentedFetch = async function hasheeAnalyticsFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    let pathname = '';
    try {
      const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      pathname = new URL(rawUrl, window.location.origin).pathname;
    } catch { /* Ignore URLs that cannot be parsed. */ }
    const calculationRoute = calculationRoutes[pathname];
    const isDocumentExport = pathname === '/api/chat/generate-document';
    try {
      const response = await originalFetch(input, init);
      if (calculationRoute) trackCalculation(response.ok, calculationRoute);
      if (isDocumentExport && response.ok) trackExport('/ai-chat');
      return response;
    } catch (error) {
      if (calculationRoute) trackCalculation(false, calculationRoute);
      throw error;
    }
  };
  window.fetch = instrumentedFetch;
}
