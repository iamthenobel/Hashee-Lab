-- NDPA/GAID privacy operations: user-submitted rights requests and consent evidence.
-- This migration is additive. It does not delete or alter existing user data.

CREATE TABLE IF NOT EXISTS public.privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  request_type text NOT NULL CHECK (request_type IN (
    'access', 'rectification', 'erasure', 'restriction', 'objection',
    'portability', 'consent_withdrawal', 'other'
  )),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 4000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'in_review', 'completed', 'partially_completed', 'rejected'
  )),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz NULL
);

CREATE INDEX IF NOT EXISTS privacy_requests_user_created_idx
  ON public.privacy_requests(user_id, created_at DESC);

ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS privacy_requests_select_own ON public.privacy_requests;
CREATE POLICY privacy_requests_select_own ON public.privacy_requests
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
DROP POLICY IF EXISTS privacy_requests_insert_own ON public.privacy_requests;
CREATE POLICY privacy_requests_insert_own ON public.privacy_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND closed_at IS NULL
  );
REVOKE ALL ON public.privacy_requests FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.privacy_requests TO authenticated;

CREATE TABLE IF NOT EXISTS public.privacy_consent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  consent_type text NOT NULL CHECK (consent_type IN ('analytics', 'marketing')),
  granted boolean NOT NULL,
  notice_version text NOT NULL CHECK (char_length(notice_version) BETWEEN 1 AND 40),
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS privacy_consent_events_user_recorded_idx
  ON public.privacy_consent_events(user_id, recorded_at DESC);

ALTER TABLE public.privacy_consent_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_consent_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS privacy_consent_events_select_own ON public.privacy_consent_events;
CREATE POLICY privacy_consent_events_select_own ON public.privacy_consent_events
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
DROP POLICY IF EXISTS privacy_consent_events_insert_own ON public.privacy_consent_events;
CREATE POLICY privacy_consent_events_insert_own ON public.privacy_consent_events
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
REVOKE ALL ON public.privacy_consent_events FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.privacy_consent_events TO authenticated;

COMMENT ON TABLE public.privacy_requests IS
  'Authenticated data-subject rights requests. Submission records a request; it does not itself delete an account or complete the request.';
COMMENT ON TABLE public.privacy_consent_events IS
  'Append-only consent evidence for authenticated analytics and marketing choices. A withdrawn choice is a new event, not an overwrite.';
