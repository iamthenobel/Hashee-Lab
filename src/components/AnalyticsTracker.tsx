import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { hasAnalyticsConsent, trackEvent } from '../lib/analytics';

export function AnalyticsTracker() {
  const location = useLocation();
  useEffect(() => {
    if (!hasAnalyticsConsent()) return;
    trackEvent('page_view', location.pathname);
    if (location.pathname !== '/') trackEvent('tool_open', location.pathname);
    const returning = (() => {
      try { const seen = sessionStorage.getItem('hashee.analytics.seen'); if (seen) return true; sessionStorage.setItem('hashee.analytics.seen', '1'); } catch { /* No session storage. */ }
      return false;
    })();
    if (returning) trackEvent('returning_user', location.pathname);
  }, [location.pathname]);
  return null;
}
