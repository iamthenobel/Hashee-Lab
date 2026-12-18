import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type AuthUser = { id: string; name: string; email: string; image?: string | null };
type AuthSession = { access_token?: string; token?: string; expires_at?: number };
type AppConfig = { VITE_NEON_AUTH_URL?: string; VITE_NEON_DATA_API_URL?: string };
type AuthContextValue = {
  user: AuthUser | null;
  session: AuthSession | null;
  loading: boolean;
  signUp: (input: { name: string; email: string; password: string }) => Promise<AuthUser | null>;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signInWithGoogle: (callbackURL?: string) => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string>;
  refreshSession: () => Promise<AuthUser | null>;
};

declare global {
  interface Window {
    __APP_CONFIG__?: AppConfig;
  }
}

function normalizeAuthUrl(value?: string): string {
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

let authUrlPromise: Promise<string> | undefined;

async function getAuthUrl(): Promise<string> {
  const configuredUrl = normalizeAuthUrl(
    window.__APP_CONFIG__?.VITE_NEON_AUTH_URL || import.meta.env.VITE_NEON_AUTH_URL
  );
  if (configuredUrl) return configuredUrl;

  if (!authUrlPromise) {
    authUrlPromise = (async () => {
      try {
        const response = await fetch('/api/config', {
          cache: 'no-store',
          headers: { accept: 'application/json' }
        });
        if (!response.ok) throw new Error(`Configuration API returned HTTP ${response.status}`);
        const config = await response.json() as AppConfig;
        window.__APP_CONFIG__ = { ...window.__APP_CONFIG__, ...config };
        const url = normalizeAuthUrl(config.VITE_NEON_AUTH_URL);
        if (!url) throw new Error('The server did not provide VITE_NEON_AUTH_URL.');
        return url;
      } catch (error) {
        authUrlPromise = undefined;
        throw new Error(
          error instanceof Error
            ? `Neon Auth configuration could not be loaded: ${error.message}`
            : 'Neon Auth configuration could not be loaded.'
        );
      }
    })();
  }

  return authUrlPromise;
}

async function authRequest(path: string, init: RequestInit = {}) {
  const authUrl = await getAuthUrl();
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set('content-type', 'application/json');
  const response = await fetch(authUrl + path, { ...init, credentials: 'include', headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.message || payload?.error?.message || `Authentication request failed (HTTP ${response.status}).`);
  return payload?.data ?? payload;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const result = await authRequest('/get-session', { method: 'GET', headers: {} });
      const nextUser = result?.user ? { id: result.user.id, name: result.user.name || '', email: result.user.email || '', image: result.user.image } : null;
      setUser(nextUser);
      setSession(result?.session || null);
      return nextUser;
    } catch {
      setUser(null);
      setSession(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refreshSession(); }, [refreshSession]);

  const signUp = useCallback(async (input: { name: string; email: string; password: string }) => {
    const result = await authRequest('/sign-up/email', { method: 'POST', body: JSON.stringify(input) });
    const currentUser = await refreshSession();
    return currentUser || (result?.user ? { id: result.user.id, name: result.user.name || input.name, email: result.user.email || input.email, image: result.user.image } : null);
  }, [refreshSession]);

  const signIn = useCallback(async (input: { email: string; password: string }) => {
    await authRequest('/sign-in/email', { method: 'POST', body: JSON.stringify(input) });
    await refreshSession();
  }, [refreshSession]);

  const signInWithGoogle = useCallback(async (callbackURL = window.location.origin + '/auth/callback') => {
    const result = await authRequest('/sign-in/social', { method: 'POST', body: JSON.stringify({ provider: 'google', callbackURL, errorCallbackURL: window.location.origin + '/login' }) });
    if (!result?.url) throw new Error('Google sign-in did not return an authorization URL.');
    window.location.assign(result.url);
  }, []);

  const signOut = useCallback(async () => {
    await authRequest('/sign-out', { method: 'POST', body: JSON.stringify({}) });
    setUser(null);
    setSession(null);
  }, []);

  const getAccessToken = useCallback(async () => {
    const authUrl = await getAuthUrl();
    const response = await fetch(authUrl + '/get-session', {
      method: 'GET',
      credentials: 'include',
      headers: { accept: 'application/json' }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || payload?.error?.message || `Session lookup failed (HTTP ${response.status}).`);
    }
    const result = payload?.data ?? payload;
    const token = response.headers.get('set-auth-jwt')
      || result?.session?.access_token
      || result?.session?.token
      || session?.access_token
      || session?.token;
    if (token) return token as string;

    const tokenResult = await authRequest('/token', { method: 'GET', headers: {} });
    const fallbackToken = tokenResult?.token || tokenResult?.access_token;
    if (!fallbackToken) throw new Error('The session is active, but Neon did not return a Data API JWT.');
    return fallbackToken as string;
  }, [session]);

  const value = useMemo(() => ({ user, session, loading, signUp, signIn, signInWithGoogle, signOut, getAccessToken, refreshSession }), [user, session, loading, signUp, signIn, signInWithGoogle, signOut, getAccessToken, refreshSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
