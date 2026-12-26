-- Apply ONLY to the isolated staging Neon branch.
CREATE TABLE IF NOT EXISTS public.beta_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('bug','feature_request','usability','scientific_concern','suggestion')),
  severity text NOT NULL CHECK (severity IN ('critical','high','medium','low')),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 5 AND 140),
  description text NOT NULL CHECK (char_length(description) BETWEEN 20 AND 4000),
  steps text NOT NULL DEFAULT '' CHECK (char_length(steps) <= 3000),
  expected text NOT NULL DEFAULT '' CHECK (char_length(expected) <= 2000),
  actual text NOT NULL DEFAULT '' CHECK (char_length(actual) <= 2000),
  route text NOT NULL CHECK (char_length(route) <= 160 AND left(route, 1) = '/' AND position('?' in route) = 0),
  app_version text NOT NULL CHECK (char_length(app_version) BETWEEN 1 AND 40),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','triaged','in_progress','blocked','resolved','retested','closed','wont_fix','duplicate')),
  assigned_to text, resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz
);
CREATE INDEX IF NOT EXISTS beta_feedback_triage_idx ON public.beta_feedback(status, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS beta_feedback_category_idx ON public.beta_feedback(category, created_at DESC);
ALTER TABLE public.beta_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beta_feedback FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS beta_feedback_anon_insert ON public.beta_feedback;
CREATE POLICY beta_feedback_anon_insert ON public.beta_feedback FOR INSERT TO anonymous
  WITH CHECK (status = 'new' AND assigned_to IS NULL AND resolution_notes IS NULL AND resolved_at IS NULL);
REVOKE ALL ON public.beta_feedback FROM PUBLIC, anonymous, authenticated;
GRANT USAGE ON SCHEMA public TO anonymous;
GRANT INSERT ON public.beta_feedback TO anonymous;
-- No anonymous/authenticated SELECT, UPDATE, or DELETE. Maintainers triage in Neon SQL Editor.
