import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createInternalNeonAuth } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';
import { publicConfig } from '../lib/public-config';
import { trackEvent } from '../lib/analytics';

type AuthUser = { id: string; name: string; email: string; image?: string | null; emailVerified: boolean | null };
type AuthSession = { token?: string; expiresAt?: Date };
type AuthContextValue = {
  user: AuthUser | null;
  session: AuthSession | null;
  loading: boolean;
  signUp: (input: { name: string; email: string; password: string }) => Promise<AuthUser | null>;
  signIn: (input: { email: string; password: string }) => Promise<AuthUser | null>;
  signInWithGoogle: (callbackURL?: string) => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<void>;
  verifyEmailOtp: (email: string, otp: string) => Promise<AuthUser | null>;
  sendVerificationEmail: (email: string) => Promise<void>;
  refreshSession: () => Promise<AuthUser | null>;
};

const authUrl = publicConfig.neonAuthUrl;

if (!authUrl) {
  throw new Error('Neon Auth is not configured. Set VITE_NEON_AUTH_URL in the build environment or expose it through /runtime-config.js.');
}

// Credentials belong in Better Auth's fetchOptions, not the
// internal factory's SDK-header-only fetchOptions argument.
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
            image: result.user.image,
            emailVerified: typeof result.user.emailVerified === 'boolean' ? result.user.emailVerified : null
          }
        : null;

      setUser(nextUser);
      setSession(result?.session ? {
        token: result.session.access_token || result.session.token,
        expiresAt: result.session.expiresAt
      } : null);
      return nextUser;
    } catch (error) {
      setUser(null);
      setSession(null);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refreshSession().catch(() => undefined); }, [refreshSession]);

  const signUp = useCallback(async (input: { name: string; email: string; password: string }) => {
    if (input.password.length < 12 || input.password.length > 128) throw new Error('Use a password between 12 and 128 characters.');
    const response = await authClient.signUp.email(input);
    const result = unwrapAuthResult<{ user?: any }>(response);
    const currentUser = await refreshSession();
    trackEvent('user_registered');
    return currentUser || (result?.user ? {
      id: result.user.id,
      name: result.user.name || input.name,
      email: result.user.email || input.email,
      image: result.user.image,
      emailVerified: typeof result.user.emailVerified === 'boolean' ? result.user.emailVerified : null
    } : null);
  }, [refreshSession]);

  const signIn = useCallback(async (input: { email: string; password: string }) => {
    unwrapAuthResult(await authClient.signIn.email(input));
    return refreshSession();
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
    // Managed Neon Auth returns its Data API JWT as session.token.
    // Prefer that session JWT, especially after OAuth, where the callback
    // exchange may already have finalized the session cookie.
    const sessionResponse = await authClient.getSession();
    const sessionResult = unwrapAuthResult<{ session?: any }>(sessionResponse);
    let token = sessionResult?.session?.access_token || sessionResult?.session?.token;

    // Older SDK responses may omit the JWT from getSession(); use the
    // dedicated JWT endpoint as a compatibility fallback.
    if (typeof token !== 'string' || !token) {
      const tokenResponse = await (authClient as unknown as { token: () => Promise<unknown> }).token();
      const tokenResult = unwrapAuthResult<{ token?: string }>(tokenResponse);
      token = tokenResult?.token;
    }

    if (typeof token !== 'string' || !token) {
      throw new Error('Neon Auth session is active, but no Data API JWT was returned. Please retry sign-in. If this persists, the session response needs inspection.');
    }

    setSession(current => ({ ...current, token }));
    return token;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = authClient as unknown as {
      emailOtp: { requestPasswordReset: (input: { email: string }) => Promise<unknown> };
    };
    unwrapAuthResult(await client.emailOtp.requestPasswordReset({ email: email.trim() }));
  }, []);

  const resetPassword = useCallback(async (email: string, otp: string, newPassword: string) => {
    if (newPassword.length < 12 || newPassword.length > 128) throw new Error('Use a password between 12 and 128 characters.');
    const client = authClient as unknown as {
      emailOtp: { resetPassword: (input: { email: string; otp: string; password: string }) => Promise<unknown> };
    };
    unwrapAuthResult(await client.emailOtp.resetPassword({ email: email.trim(), otp: otp.trim(), password: newPassword }));
  }, []);

  const sendVerificationEmail = useCallback(async (email: string) => {
    const client = authClient as unknown as {
      emailOtp: { sendVerificationOtp: (input: { email: string; type: 'email-verification' }) => Promise<unknown> };
    };
    unwrapAuthResult(await client.emailOtp.sendVerificationOtp({ email: email.trim(), type: 'email-verification' }));
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, otp: string) => {
    const client = authClient as unknown as {
      emailOtp: { verifyEmail: (input: { email: string; otp: string }) => Promise<unknown> };
    };
    unwrapAuthResult(await client.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() }));
    return refreshSession();
  }, [refreshSession]);

  const value = useMemo(() => ({
    user, session, loading, signUp, signIn, signInWithGoogle,
    signOut, getAccessToken, requestPasswordReset, resetPassword, sendVerificationEmail, verifyEmailOtp, refreshSession
  }), [user, session, loading, signUp, signIn, signInWithGoogle, signOut, getAccessToken, requestPasswordReset, resetPassword, sendVerificationEmail, verifyEmailOtp, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
