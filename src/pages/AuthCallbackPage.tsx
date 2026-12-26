import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { getUserProfile } from '../lib/neon-data';

export function AuthCallbackPage() {
  const { loading, getAccessToken, refreshSession } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('Completing Google sign-in…');
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (loading) return;
    let active = true;

    void (async () => {
      try {
        setMessage('Verifying your Google session…');
        const user = await refreshSession();
        if (!user) {
          throw new Error('Google authorization completed, but Neon Auth did not return an active session. Please retry sign-in. If this persists, the Neon Auth response and browser cookie exchange need further diagnosis.');
        }

        if (active) setMessage('Retrieving your access token…');
        const token = await getAccessToken();

        if (active) setMessage('Loading your profile…');
        try {
          const profile = await getUserProfile(token);
          if (active) navigate(profile && profile.age !== null && profile.age >= 18 ? '/ai-chat' : '/onboarding', { replace: true });
        } catch {
          // Authentication has succeeded. A profile/data API outage must not
          // be presented as a failed Google sign-in or discard the session.
          if (active) {
            setSignedIn(false);
            setMessage('You are signed in, but your profile could not be loaded. Please retry sign-in to complete eligibility checks.');
          }
        }
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : 'Sign-in could not be completed.');
        }
      }
    })();

    return () => { active = false; };
  }, [loading, getAccessToken, refreshSession, navigate]);

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-heading">
          <span>AUTHENTICATION</span>
          <h1>{message}</h1>
          <p>Your Google account remains registered if this sign-in attempt fails.</p>
        </div>
        <a className="auth-submit" href={signedIn ? "/ai-chat" : "/login"}>{signedIn ? "Continue to Hashee Lab" : "Return to sign in"}</a>
      </div>
    </main>
  );
}
