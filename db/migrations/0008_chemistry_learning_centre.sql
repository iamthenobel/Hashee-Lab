-- Chemistry Learning Centre: hierarchical, searchable, source-attributed content.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.chemistry_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  parent_id uuid REFERENCES public.chemistry_categories(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chemistry_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.chemistry_categories(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.chemistry_topics(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chemistry_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES public.chemistry_topics(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  content_markdown text NOT NULL DEFAULT '',
  author text,
  reading_minutes integer NOT NULL DEFAULT 5 CHECK (reading_minutes BETWEEN 1 AND 240),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  source_key text,
  source_url text,
  license text,
  attribution text,
  source_updated_at timestamptz,
  content_hash text,
  search_document tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(content_markdown,'')), 'C')
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_key)
);

CREATE TABLE IF NOT EXISTS public.chemistry_lesson_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.chemistry_lessons(id) ON DELETE CASCADE,
  heading text NOT NULL,
  content_markdown text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.chemistry_learning_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid REFERENCES public.chemistry_topics(id) ON DELETE SET NULL,
  lesson_id uuid REFERENCES public.chemistry_lessons(id) ON DELETE CASCADE,
  source_name text NOT NULL,
  source_id text,
  title text NOT NULL,
  url text NOT NULL,
  author text,
  license text,
  attribution text,
  reuse_allowed boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_name, source_id)
);

CREATE TABLE IF NOT EXISTS public.chemistry_compounds (
  cid bigint PRIMARY KEY,
  preferred_name text,
  molecular_formula text,
  molecular_weight numeric,
  iupac_name text,
  canonical_smiles text,
  inchi text,
  inchikey text,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  raw_properties jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.chemistry_lesson_compounds (
  lesson_id uuid NOT NULL REFERENCES public.chemistry_lessons(id) ON DELETE CASCADE,
  cid bigint NOT NULL REFERENCES public.chemistry_compounds(cid) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, cid)
);

CREATE TABLE IF NOT EXISTS public.chemistry_bookmarks (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.chemistry_lessons(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS public.chemistry_reading_progress (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.chemistry_lessons(id) ON DELETE CASCADE,
  progress_percent integer NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  completed_at timestamptz,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS public.chemistry_import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','completed','partial','failed')),
  discovered_count integer NOT NULL DEFAULT 0,
  imported_count integer NOT NULL DEFAULT 0,
  skipped_count integer NOT NULL DEFAULT 0,
  error_count integer NOT NULL DEFAULT 0,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.chemistry_import_logs (
  id bigserial PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES public.chemistry_import_jobs(id) ON DELETE CASCADE,
  source_key text,
  level text NOT NULL CHECK (level IN ('info','warning','error')),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chemistry_categories_parent_idx ON public.chemistry_categories(parent_id, sort_order);
CREATE INDEX IF NOT EXISTS chemistry_topics_category_idx ON public.chemistry_topics(category_id, parent_id, sort_order);
CREATE INDEX IF NOT EXISTS chemistry_lessons_topic_status_idx ON public.chemistry_lessons(topic_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS chemistry_lessons_search_idx ON public.chemistry_lessons USING gin(search_document);
CREATE INDEX IF NOT EXISTS chemistry_resources_topic_idx ON public.chemistry_learning_resources(topic_id);
CREATE INDEX IF NOT EXISTS chemistry_resources_lesson_idx ON public.chemistry_learning_resources(lesson_id);
CREATE INDEX IF NOT EXISTS chemistry_progress_user_recent_idx ON public.chemistry_reading_progress(user_id, last_read_at DESC);

CREATE OR REPLACE FUNCTION public.is_chemistry_learning_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, neon_auth, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM neon_auth."user" u
    WHERE u.id = auth.uid()
      AND lower(u.email) = 'iamtheboss357286@gmail.com'
      AND u."emailVerified" IS TRUE
  );
$$;
REVOKE ALL ON FUNCTION public.is_chemistry_learning_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_chemistry_learning_admin() TO authenticated, anonymous;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'chemistry_categories','chemistry_topics','chemistry_lessons',
    'chemistry_lesson_sections','chemistry_learning_resources',
    'chemistry_compounds','chemistry_lesson_compounds',
    'chemistry_bookmarks','chemistry_reading_progress',
    'chemistry_import_jobs','chemistry_import_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS chemistry_public_categories ON public.chemistry_categories;
CREATE POLICY chemistry_public_categories ON public.chemistry_categories FOR SELECT TO anonymous, authenticated USING (true);
DROP POLICY IF EXISTS chemistry_public_topics ON public.chemistry_topics;
CREATE POLICY chemistry_public_topics ON public.chemistry_topics FOR SELECT TO anonymous, authenticated USING (true);
DROP POLICY IF EXISTS chemistry_public_lessons ON public.chemistry_lessons;
CREATE POLICY chemistry_public_lessons ON public.chemistry_lessons FOR SELECT TO anonymous, authenticated USING (status = 'published' OR public.is_chemistry_learning_admin());
DROP POLICY IF EXISTS chemistry_public_sections ON public.chemistry_lesson_sections;
CREATE POLICY chemistry_public_sections ON public.chemistry_lesson_sections FOR SELECT TO anonymous, authenticated USING (
  EXISTS (SELECT 1 FROM public.chemistry_lessons l WHERE l.id = lesson_id AND (l.status = 'published' OR public.is_chemistry_learning_admin()))
);
DROP POLICY IF EXISTS chemistry_public_resources ON public.chemistry_learning_resources;
CREATE POLICY chemistry_public_resources ON public.chemistry_learning_resources FOR SELECT TO anonymous, authenticated USING (true);
DROP POLICY IF EXISTS chemistry_public_compounds ON public.chemistry_compounds;
CREATE POLICY chemistry_public_compounds ON public.chemistry_compounds FOR SELECT TO anonymous, authenticated USING (true);
DROP POLICY IF EXISTS chemistry_public_lesson_compounds ON public.chemistry_lesson_compounds;
CREATE POLICY chemistry_public_lesson_compounds ON public.chemistry_lesson_compounds FOR SELECT TO anonymous, authenticated USING (true);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'chemistry_categories','chemistry_topics','chemistry_lessons',
    'chemistry_lesson_sections','chemistry_learning_resources',
    'chemistry_compounds','chemistry_lesson_compounds'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS chemistry_admin_write ON public.%I', t);
    EXECUTE format('CREATE POLICY chemistry_admin_write ON public.%I FOR ALL TO authenticated USING (public.is_chemistry_learning_admin()) WITH CHECK (public.is_chemistry_learning_admin())', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT SELECT ON public.%I TO anonymous', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS chemistry_bookmarks_own ON public.chemistry_bookmarks;
CREATE POLICY chemistry_bookmarks_own ON public.chemistry_bookmarks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS chemistry_progress_own ON public.chemistry_reading_progress;
CREATE POLICY chemistry_progress_own ON public.chemistry_reading_progress FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
GRANT SELECT, INSERT, DELETE ON public.chemistry_bookmarks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.chemistry_reading_progress TO authenticated;

DROP POLICY IF EXISTS chemistry_admin_jobs ON public.chemistry_import_jobs;
CREATE POLICY chemistry_admin_jobs ON public.chemistry_import_jobs FOR ALL TO authenticated USING (public.is_chemistry_learning_admin()) WITH CHECK (public.is_chemistry_learning_admin());
DROP POLICY IF EXISTS chemistry_admin_logs ON public.chemistry_import_logs;
CREATE POLICY chemistry_admin_logs ON public.chemistry_import_logs FOR ALL TO authenticated USING (public.is_chemistry_learning_admin()) WITH CHECK (public.is_chemistry_learning_admin());
GRANT SELECT, INSERT, UPDATE ON public.chemistry_import_jobs TO authenticated;
GRANT SELECT, INSERT ON public.chemistry_import_logs TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.chemistry_import_logs_id_seq TO authenticated;

COMMENT ON TABLE public.chemistry_lessons IS 'Source-attributed chemistry learning content. Only published lessons are publicly readable.';
COMMENT ON TABLE public.chemistry_import_jobs IS 'Auditable import runs and incremental source discovery results.';
