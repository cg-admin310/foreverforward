-- ============================================================================
-- Migration 020: Forever Forward signature courses
-- Description: Adds what makes a Forever Forward course different from the
--   courses partner orgs build:
--     - chapters (net_course_modules)
--     - new step kinds: reflection, action (missions), interactive (3D scenes),
--       sponsor (sponsor pages)
--     - up to 4 sponsor slots per course (net_sponsors, net_course_sponsors)
--     - members' private journal answers (net_responses)
--     - certificates (net_certificates) and XP (net_xp_events)
--   Only the host org can own a signature course; a trigger enforces it.
--
-- Additive and re-runnable. Apply AFTER 019, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Courses: tier and signature settings
-- ---------------------------------------------------------------------------
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS tier TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS tagline TEXT;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS accent_color TEXT;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS stage_theme TEXT;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS plan_title TEXT;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS awards_certificate BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS game_mode BOOLEAN NOT NULL DEFAULT false;
-- A class leaderboard for game-mode courses (first name and last initial only).
-- An org admin can turn it off for any offering.
ALTER TABLE net_offerings ADD COLUMN IF NOT EXISTS show_leaderboard BOOLEAN NOT NULL DEFAULT true;

-- Chapter discussion threads: one per course chapter in each org, found by key.
ALTER TABLE net_posts ADD COLUMN IF NOT EXISTS thread_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_net_posts_thread ON net_posts(org_id, thread_key) WHERE thread_key IS NOT NULL;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS next_step_label TEXT;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS next_step_url TEXT;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'net_courses_tier_chk') THEN
    ALTER TABLE net_courses ADD CONSTRAINT net_courses_tier_chk CHECK (tier IN ('standard', 'signature'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'net_courses_stage_chk') THEN
    ALTER TABLE net_courses ADD CONSTRAINT net_courses_stage_chk
      CHECK (stage_theme IS NULL OR stage_theme IN ('ember', 'orbit'));
  END IF;
END $$;

-- Only the host org (Forever Forward) can own a signature course.
CREATE OR REPLACE FUNCTION net_signature_host_only() RETURNS trigger AS $$
BEGIN
  IF NEW.tier = 'signature' AND NOT EXISTS (
    SELECT 1 FROM net_orgs WHERE id = NEW.org_id AND is_host
  ) THEN
    RAISE EXCEPTION 'Only the host organization can own a signature course';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS net_courses_signature_host_only ON net_courses;
CREATE TRIGGER net_courses_signature_host_only
  BEFORE INSERT OR UPDATE OF tier, org_id ON net_courses
  FOR EACH ROW EXECUTE FUNCTION net_signature_host_only();

-- ---------------------------------------------------------------------------
-- Chapters
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES net_courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  summary TEXT,
  cover_image_url TEXT,
  cover_scene TEXT,
  facilitator_notes TEXT,
  sponsor_slot INTEGER CHECK (sponsor_slot IS NULL OR sponsor_slot BETWEEN 1 AND 4),
  seed_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_course_modules_course ON net_course_modules(course_id, position);
CREATE UNIQUE INDEX IF NOT EXISTS net_course_modules_seed_key
  ON net_course_modules(course_id, seed_key) WHERE seed_key IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Steps: chapter, new kinds, scenes, sponsor slots
-- ---------------------------------------------------------------------------
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES net_course_modules(id) ON DELETE SET NULL;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS role TEXT;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS checklist JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS scene TEXT;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS scene_config JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS sponsor_slot INTEGER;
ALTER TABLE net_course_items ADD COLUMN IF NOT EXISTS seed_key TEXT;
CREATE INDEX IF NOT EXISTS idx_net_course_items_module ON net_course_items(module_id);
CREATE UNIQUE INDEX IF NOT EXISTS net_course_items_seed_key
  ON net_course_items(course_id, seed_key) WHERE seed_key IS NOT NULL;

-- 019 created two unnamed CHECKs on kind: one allowing only segment/lesson,
-- one requiring a lesson on every non-segment step. Drop every CHECK that
-- mentions kind (including ours, on a re-run) and add the new named ones.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'net_course_items'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%kind%'
  LOOP
    EXECUTE format('ALTER TABLE net_course_items DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE net_course_items ADD CONSTRAINT net_course_items_kind_chk
  CHECK (kind IN ('segment', 'lesson', 'reflection', 'action', 'interactive', 'sponsor'));
ALTER TABLE net_course_items ADD CONSTRAINT net_course_items_shape_chk
  CHECK (
    (kind <> 'lesson' OR lesson_id IS NOT NULL)
    AND (kind <> 'interactive' OR scene IS NOT NULL)
    AND (kind <> 'sponsor' OR sponsor_slot IS NOT NULL)
  );

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'net_course_items_role_chk') THEN
    ALTER TABLE net_course_items ADD CONSTRAINT net_course_items_role_chk
      CHECK (role IS NULL OR role IN ('open', 'return'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'net_course_items_slot_chk') THEN
    ALTER TABLE net_course_items ADD CONSTRAINT net_course_items_slot_chk
      CHECK (sponsor_slot IS NULL OR sponsor_slot BETWEEN 1 AND 4);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Sponsors. An org keeps a list of its sponsors; a course has up to 4 slots.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  logo_url TEXT,
  logo_on_dark_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#1A1A1A',
  accent_color TEXT NOT NULL DEFAULT '#C9A84C',
  font TEXT NOT NULL DEFAULT 'sans',
  message TEXT,
  link_url TEXT,
  business_type TEXT NOT NULL DEFAULT 'office'
    CHECK (business_type IN ('store', 'restaurant', 'office', 'clinic', 'warehouse', 'school')),
  is_sample BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_sponsors_org ON net_sponsors(org_id);

CREATE TABLE IF NOT EXISTS net_course_sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES net_courses(id) ON DELETE CASCADE,
  slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 4),
  sponsor_id UUID NOT NULL REFERENCES net_sponsors(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, slot)
);

-- ---------------------------------------------------------------------------
-- Journal answers. Private to the member: reached only through server
-- actions that check the enrollment belongs to the signed-in member. The
-- item FK has no cascade on purpose, so a course edit can't erase a journal.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES net_course_items(id),
  body TEXT NOT NULL DEFAULT '',
  checked JSONB NOT NULL DEFAULT '[]'::jsonb,
  accepted BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id, item_id)
);
CREATE INDEX IF NOT EXISTS idx_net_responses_member ON net_responses(member_id);

-- ---------------------------------------------------------------------------
-- Certificates. A snapshot, so later renames don't rewrite an issued one.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID UNIQUE REFERENCES net_enrollments(id) ON DELETE SET NULL,
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  code TEXT UNIQUE NOT NULL,
  member_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  org_name TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- XP for game-mode courses. One row per reason, so points can't be farmed.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_xp_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  points INTEGER NOT NULL CHECK (points >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id, reason)
);

-- ---------------------------------------------------------------------------
-- updated_at triggers + RLS (same model as 019: staff at the database, members
-- only through server actions). Journal answers get no staff policy at all.
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['net_course_modules', 'net_sponsors', 'net_responses'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s '
      'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  END LOOP;

  FOREACH t IN ARRAY ARRAY[
    'net_course_modules', 'net_sponsors', 'net_course_sponsors', 'net_certificates', 'net_xp_events'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;

ALTER TABLE net_responses ENABLE ROW LEVEL SECURITY;
