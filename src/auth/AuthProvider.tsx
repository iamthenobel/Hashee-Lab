import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createInternalNeonAuth } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';
import { publicConfig } from '../lib/public-config';

type AuthUser = { id: string; name: string; email: string; image?: string | null };
type AuthSession = { token?: string; expiresAt?: Date };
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

const authUrl = publicConfig.neonAuthUrl;

if (!authUrl) {
  throw new Error('Neon Auth is not configured. Set VITE_NEON_AUTH_URL in the build environment or expose it through /runtime-config.js.');
}

// createAuthClient() returns only the Better Auth adapter API. The internal
// factory also exposes getJWTToken(), which is required for Neon Data API RLS.
const neonAuth = createInternalNeonAuth(authUrl, {
  adapter: BetterAuthReactAdapter({
    fetchOptions: { credentials: 'include' }
  })
});
const authClient = neonAuth.adapter;

function unwrapAuthResult<T>(response: any): T {
  if (response?.error) {
    throw new Error(response.error.message || 'Neon Auth request failed.');
  }
  return (response?.data ?? response) as T;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const response = await authClient.getSession();
      const result = unwrapAuthResult<{ user?: any; session?: any }>(response);
      const nextUser = result?.user
        ? {
            id: result.user.id,
            name: result.user.name || '',
            email: result.user.email || '',
            image: result.user.image
          }
        : null;

      setUser(nextUser);
      setSession(result?.session ? {
        token: result.session.token,
        expiresAt: result.session.expiresAt
      } : null);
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
    const response = await authClient.signUp.email(input);
    const result = unwrapAuthResult<{ user?: any }>(response);
    const currentUser = await refreshSession();
    return currentUser || (result?.user ? {
      id: result.user.id,
      name: result.user.name || input.name,
      email: result.user.email || input.email,
      image: result.user.image
    } : null);
  }, [refreshSession]);

  const signIn = useCallback(async (input: { email: string; password: string }) => {
    unwrapAuthResult(await authClient.signIn.email(input));
    await refreshSession();
  }, [refreshSession]);

  const signInWithGoogle = useCallback(async (callbackURL = window.location.origin + '/auth/callback') => {
    unwrapAuthResult(await authClient.signIn.social({
      provider: 'google',
      callbackURL,
      errorCallbackURL: window.location.origin + '/login'
    }));
  }, []);

  const signOut = useCallback(async () => {
    unwrapAuthResult(await authClient.signOut());
    setUser(null);
    setSession(null);
  }, []);

  const getAccessToken = useCallback(async () => {
    // Request the JWT endpoint explicitly. Some @neon/auth 0.8.x adapter
    // combinations proxy an unavailable getJWTToken method as an API route,
    // which returns 404 instead of a JWT.
    const response = await fetch(`${authUrl.replace(/\\/$/, '')}/token`, {
      method: 'GET',
      credentials: 'include',
      headers: { accept: 'application/json' },
      cache: 'no-store'
    });

    const responseText = await response.text();
    if (!response.ok) {
      throw new Error(`Neon Auth token endpoint returned HTTP ${response.status}.`);
    }

    let payload: any;
    try {
      payload = responseText ? JSON.parse(responseText) : null;
    } catch {
      payload = responseText;
    }

    const token = typeof payload === 'string'
      ? payload
      : payload?.token ?? payload?.access_token ?? payload?.jwt ?? payload?.data?.token;

    if (typeof token !== 'string' || !token) {
      throw new Error('Neon Auth returned no JWT from its /token endpoint.');
    }

    setSession(current => ({ ...current, token }));
    return token;
  }, []);

  const value = useMemo(() => ({
    user, session, loading, signUp, signIn, signInWithGoogle,
    signOut, getAccessToken, refreshSession
  }), [user, session, loading, signUp, signIn, signInWithGoogle, signOut, getAccessToken, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
