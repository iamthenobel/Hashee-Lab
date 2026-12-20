-- Admin-only lead directory exposed through Neon Data API RPC.
-- The database validates the caller's signed-in identity; no separate dashboard password or
-- client-side-only email gate is used. Only the named, verified account can execute this function.

CREATE OR REPLACE FUNCTION public.admin_lead_directory()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, neon_auth, auth
AS $function$
DECLARE
  result jsonb;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM neon_auth."user" AS admin_user
    WHERE admin_user.id = auth.uid()
      AND lower(admin_user.email) = 'iamtheboss357286@gmail.com'
      AND admin_user."emailVerified" IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'generatedAt', now(),
    'totalUsers', count(*)::integer,
    'marketingOptIns', count(*) FILTER (WHERE profile.marketing_consent IS TRUE)::integer,
    'leads', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'userId', auth_user.id,
          'email', auth_user.email,
          'name', coalesce(nullif(profile.full_name, ''), auth_user.name),
          'registeredAt', auth_user."createdAt",
          'country', profile.country,
          'occupation', profile.occupation,
          'educationLevel', profile.education_level,
          'primaryUse', profile.primary_use,
          'discoverySource', profile.discovery_source,
          'marketingConsent', coalesce(profile.marketing_consent, false)
        )
        ORDER BY auth_user."createdAt" DESC
      ),
      '[]'::jsonb
    )
  )
  INTO result
  FROM neon_auth."user" AS auth_user
  LEFT JOIN public.user_profiles AS profile ON profile.user_id = auth_user.id;

  RETURN result;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_lead_directory() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_lead_directory() TO authenticated;
