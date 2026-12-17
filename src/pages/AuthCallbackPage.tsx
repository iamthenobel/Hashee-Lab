import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { getUserProfile } from '../lib/neon-data';

export function AuthCallbackPage() {
  const { loading, getAccessToken, refreshSession } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('Completing Google sign-in…');
  useEffect(() => {
    if (loading) return;
    let active = true;
    void (async () => {
      try {
        await refreshSession();
        const token = await getAccessToken();
        const profile = await getUserProfile(token);
        if (active) navigate(profile ? '/ai-chat' : '/onboarding', { replace: true });
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'Sign-in could not be completed.');
      }
    })();
    return () => { active = false; };
  }, [loading, getAccessToken, refreshSession, navigate]);
  return <main className="auth-page"><div className="auth-card"><div className="auth-heading"><span>AUTHENTICATION</span><h1>{message}</h1><p>You can return to the chat room at any time.</p></div><a className="auth-submit" href="/ai-chat">Return to Hashee Lab</a></div></main>;
}
