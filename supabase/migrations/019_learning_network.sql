-- ============================================================================
-- Migration 019: Forever Forward Learning Network
-- Description: A multi-organization learning network. Forever Forward (the
--   host org) and partner orgs each get a branded landing page, a branded
--   registration / sign-in, and a private member portal (wall, discussions,
--   calendar, courses). Courses are built from audience-specific "segments"
--   and reusable, audience-neutral "lessons" from a shared lesson library.
--   The lesson engine rewrites a lesson for how each member learns best and
--   caches every version in net_lesson_variants.
--
--   Identity reuses `members` (migration 016). Forever Forward staff (`users`)
--   are network super-admins.
--
-- Additive only: creates net_* tables and one storage bucket. Touches nothing
-- that exists. Re-runnable. Apply by pasting into the Supabase SQL editor.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- ORGS — one row per organization on the network. Exactly one is the host.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_orgs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT,
  about TEXT,
  logo_url TEXT,
  hero_image_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#1A1A1A',
  accent_color TEXT NOT NULL DEFAULT '#C9A84C',
  website_url TEXT,
  contact_email TEXT,
  landing_headline TEXT,
  landing_body TEXT,
  landing_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  join_mode TEXT NOT NULL DEFAULT 'open' CHECK (join_mode IN ('open', 'approval')),
  is_host BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS net_orgs_single_host ON net_orgs (is_host) WHERE is_host;

-- ---------------------------------------------------------------------------
-- ORG MEMBERS — a member's standing inside one org.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_org_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'instructor', 'member')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, member_id)
);
CREATE INDEX IF NOT EXISTS idx_net_org_members_member ON net_org_members(member_id);

-- ---------------------------------------------------------------------------
-- LESSONS — the lesson library. A lesson teaches ONE concept in plain,
-- audience-neutral language. It is the unit the lesson engine adapts.
-- key_points are the facts every adapted version must still teach.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'general',
  summary TEXT,
  body TEXT NOT NULL DEFAULT '',
  key_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  est_minutes INTEGER,
  is_shared BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_by UUID REFERENCES members(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_lessons_org ON net_lessons(org_id);

-- One cached rewrite per (lesson, style, lens). Cleared when the lesson changes.
CREATE TABLE IF NOT EXISTS net_lesson_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES net_lessons(id) ON DELETE CASCADE,
  style TEXT NOT NULL,
  lens TEXT NOT NULL,
  lens_label TEXT,
  body TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'ai' CHECK (source IN ('ai', 'authored')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lesson_id, style, lens)
);

-- ---------------------------------------------------------------------------
-- COURSES — content only. How a course is delivered (price, schedule) lives
-- on the offering, so two orgs can run the same course differently.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  summary TEXT,
  audience TEXT,
  cover_image_url TEXT,
  est_minutes INTEGER,
  pass_threshold INTEGER NOT NULL DEFAULT 70 CHECK (pass_threshold >= 0 AND pass_threshold <= 100),
  is_shared BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by UUID REFERENCES members(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, slug)
);

-- The ordered steps of a course. A 'segment' is written to the course's
-- audience (fatherhood, leadership...). A 'lesson' step points at a library
-- lesson, which is what the member can have rewritten for them.
CREATE TABLE IF NOT EXISTS net_course_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES net_courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL CHECK (kind IN ('segment', 'lesson')),
  title TEXT NOT NULL DEFAULT '',
  body TEXT,
  lesson_id UUID REFERENCES net_lessons(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (kind = 'segment' OR lesson_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_net_course_items_course ON net_course_items(course_id, position);

-- Questions belong to a lesson (its optional quiz) or to a course (optional
-- pre-test, post-test, final exam).
CREATE TABLE IF NOT EXISTS net_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('lesson', 'pretest', 'posttest', 'final')),
  lesson_id UUID REFERENCES net_lessons(id) ON DELETE CASCADE,
  course_id UUID REFERENCES net_courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  prompt TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_index INTEGER NOT NULL DEFAULT 0,
  explanation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (kind = 'lesson' AND lesson_id IS NOT NULL AND course_id IS NULL)
    OR (kind <> 'lesson' AND course_id IS NOT NULL AND lesson_id IS NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_net_questions_lesson ON net_questions(lesson_id);
CREATE INDEX IF NOT EXISTS idx_net_questions_course ON net_questions(course_id);

-- ---------------------------------------------------------------------------
-- OFFERINGS — a course an org makes available to its members: its own, or one
-- another org shared with the network.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_offerings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES net_courses(id) ON DELETE CASCADE,
  delivery TEXT NOT NULL DEFAULT 'self_paced' CHECK (delivery IN ('self_paced', 'instructor_led')),
  price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  starts_on DATE,
  ends_on DATE,
  schedule_note TEXT,
  instructor_id UUID REFERENCES members(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, course_id)
);

CREATE TABLE IF NOT EXISTS net_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id UUID NOT NULL REFERENCES net_offerings(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  access TEXT NOT NULL DEFAULT 'active' CHECK (access IN ('active', 'awaiting_payment')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  completed_item_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  percent INTEGER NOT NULL DEFAULT 0 CHECK (percent >= 0 AND percent <= 100),
  last_activity_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (offering_id, member_id)
);
CREATE INDEX IF NOT EXISTS idx_net_enrollments_member ON net_enrollments(member_id);
CREATE INDEX IF NOT EXISTS idx_net_enrollments_org ON net_enrollments(org_id);

CREATE TABLE IF NOT EXISTS net_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('lesson', 'pretest', 'posttest', 'final')),
  lesson_id UUID REFERENCES net_lessons(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_attempts_enrollment ON net_attempts(enrollment_id);

-- ---------------------------------------------------------------------------
-- LEARNER PREFERENCES — how a member likes lessons to read. The profile is
-- their default; a lesson choice overrides it for one lesson.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_learner_profiles (
  member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  occupation TEXT,
  style TEXT NOT NULL DEFAULT 'standard',
  lens TEXT NOT NULL DEFAULT 'general',
  lens_label TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS net_lesson_choices (
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES net_lessons(id) ON DELETE CASCADE,
  style TEXT NOT NULL,
  lens TEXT NOT NULL,
  lens_label TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (member_id, lesson_id)
);

-- ---------------------------------------------------------------------------
-- COMMUNITY — the wall (posts), discussions (titled threads), and calendar.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  author_id UUID REFERENCES members(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'post' CHECK (kind IN ('post', 'discussion')),
  title TEXT,
  body TEXT NOT NULL DEFAULT '',
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  pinned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_posts_org ON net_posts(org_id, created_at DESC);

CREATE TABLE IF NOT EXISTS net_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES net_posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES members(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_comments_post ON net_comments(post_id, created_at);

CREATE TABLE IF NOT EXISTS net_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  offering_id UUID REFERENCES net_offerings(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES members(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_events_org ON net_events(org_id, starts_at);

-- ---------------------------------------------------------------------------
-- updated_at triggers (reuses update_updated_at_column() from migration 001)
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'net_orgs','net_org_members','net_lessons','net_courses','net_course_items',
    'net_questions','net_offerings','net_enrollments','net_posts','net_events'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s '
      'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Same model as the LMS in migration 016: every table is locked to staff at
-- the database, and members reach their data only through server actions on
-- the service-role client, which check org membership and role on every call.
-- That keeps one org's wall, roster, and quiz answers away from another's.
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'net_orgs','net_org_members','net_lessons','net_lesson_variants','net_courses',
    'net_course_items','net_questions','net_offerings','net_enrollments','net_attempts',
    'net_learner_profiles','net_lesson_choices','net_posts','net_comments','net_events'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Storage — wall uploads, org logos, course covers. Public read by URL
-- (file names are random UUIDs); writes go through server actions.
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'network',
  'network',
  true,
  10485760, -- 10MB
  ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml',
    'application/pdf', 'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
) ON CONFLICT (id) DO NOTHING;
