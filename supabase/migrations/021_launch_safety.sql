-- ============================================================================
-- 021: Learning network launch safety
--   - youth safety: orgs that serve minors, guardian consent per org, who can
--     post, and reports of posts and comments
--   - lesson engine: a usage log for daily limits, versions that staff can
--     block, and private versions for a member's own typed-in topic
-- Additive and re-runnable. Apply AFTER 020, by pasting into the Supabase SQL
-- editor. Uses the existing members.date_of_birth, guardian_name and
-- guardian_email columns.
-- ============================================================================

-- Org settings -----------------------------------------------------------------
ALTER TABLE net_orgs ADD COLUMN IF NOT EXISTS serves_minors BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE net_orgs ADD COLUMN IF NOT EXISTS who_can_post TEXT NOT NULL DEFAULT 'everyone';
DO $$ BEGIN
  ALTER TABLE net_orgs ADD CONSTRAINT net_orgs_who_can_post_chk CHECK (who_can_post IN ('everyone', 'leaders'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Guardian consent: one per member per org that serves minors -------------------
CREATE TABLE IF NOT EXISTS net_guardian_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  guardian_name TEXT NOT NULL,
  guardian_email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'confirmed', 'declined')),
  confirmed_by TEXT CHECK (confirmed_by IN ('guardian', 'admin')),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, member_id)
);

-- Reports of posts and comments --------------------------------------------------
CREATE TABLE IF NOT EXISTS net_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  post_id UUID REFERENCES net_posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES net_comments(id) ON DELETE CASCADE,
  reporter_id UUID REFERENCES members(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolved_by UUID REFERENCES members(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (post_id IS NOT NULL OR comment_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_net_reports_org_open ON net_reports(org_id) WHERE status = 'open';

-- Lesson engine --------------------------------------------------------------------
-- Every request (samples included) is logged, for a daily limit per member.
CREATE TABLE IF NOT EXISTS net_engine_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  org_id UUID REFERENCES net_orgs(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES net_lessons(id) ON DELETE SET NULL,
  mode TEXT NOT NULL CHECK (mode IN ('sample', 'full')),
  cached BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_engine_usage_member_day ON net_engine_usage(member_id, created_at);

-- A version written for a member's own typed-in topic belongs to that member
-- only; staff can block any version so it's never served again.
ALTER TABLE net_lesson_variants ADD COLUMN IF NOT EXISTS owner_member_id UUID REFERENCES members(id) ON DELETE CASCADE;
ALTER TABLE net_lesson_variants ADD COLUMN IF NOT EXISTS blocked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE net_lesson_variants DROP CONSTRAINT IF EXISTS net_lesson_variants_lesson_id_style_lens_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_net_lesson_variants_scope
  ON net_lesson_variants (lesson_id, style, lens, COALESCE(owner_member_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- Staff-only RLS, like every other network table. Members reach these through
-- server actions that check access first.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['net_guardian_consents', 'net_reports', 'net_engine_usage'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;

-- Orgs that serve teens. Edit in Site & branding.
UPDATE net_orgs SET serves_minors = true WHERE is_host = true AND serves_minors = false;
