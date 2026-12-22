-- NDPA/GAID privacy operations: user-submitted rights requests and consent evidence.
-- Reassert RLS and FORCE RLS for all existing user-owned tables.
-- Policies and grants were inspected in production before enabling FORCE.
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages FORCE ROW LEVEL SECURITY;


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
REVOKE ALL ON public.privacy_requests FROM PUBLIC, anonymous;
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
REVOKE ALL ON public.privacy_consent_events FROM PUBLIC, anonymous;
GRANT SELECT, INSERT ON public.privacy_consent_events TO authenticated;

COMMENT ON TABLE public.privacy_requests IS
  'Authenticated data-subject rights requests. Submission records a request; it does not itself delete an account or complete the request.';
COMMENT ON TABLE public.privacy_consent_events IS
  'Append-only consent evidence for authenticated analytics and marketing choices. A withdrawn choice is a new event, not an overwrite.';


-- Admin-only review functions. Every function re-checks the verified admin identity in SQL.
CREATE OR REPLACE FUNCTION public.admin_privacy_request_directory()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, neon_auth, auth
AS $function$
DECLARE
  result jsonb;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM neon_auth."user" AS admin_user
    WHERE admin_user.id = auth.uid()
      AND lower(admin_user.email) = 'iamtheboss357286@gmail.com'
      AND admin_user."emailVerified" IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'generatedAt', now(),
    'requests', coalesce(jsonb_agg(jsonb_build_object(
      'id', request.id,
      'userId', request.user_id,
      'email', account.email,
      'requestType', request.request_type,
      'details', request.details,
      'status', request.status,
      'createdAt', request.created_at,
      'updatedAt', request.updated_at,
      'closedAt', request.closed_at
    ) ORDER BY request.created_at DESC), '[]'::jsonb)
  )
  INTO result
  FROM public.privacy_requests AS request
  LEFT JOIN neon_auth."user" AS account ON account.id = request.user_id;

  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_update_privacy_request(p_request_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, neon_auth, auth
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM neon_auth."user" AS admin_user
    WHERE admin_user.id = auth.uid()
      AND lower(admin_user.email) = 'iamtheboss357286@gmail.com'
      AND admin_user."emailVerified" IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  IF p_status NOT IN ('in_review', 'completed', 'partially_completed', 'rejected') THEN
    RAISE EXCEPTION 'Invalid privacy request status.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.privacy_requests
  SET status = p_status,
      updated_at = now(),
      closed_at = CASE WHEN p_status IN ('completed', 'partially_completed', 'rejected') THEN now() ELSE NULL END
  WHERE id = p_request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Privacy request not found.' USING ERRCODE = 'P0002';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_privacy_request_directory() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_privacy_request(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_privacy_request_directory() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_privacy_request(uuid, text) TO authenticated;
