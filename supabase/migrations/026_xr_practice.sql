-- ============================================================================
-- Migration 026: XR practice (headsets in class)
-- Description: Lets a class's instructor pair Quest headsets running the
--   Forever Forward data-center simulator, start a job for a learner on the
--   roster, pause/stop/watch it, and confirm the result.
--   (Since 027, headsets belong to the organization: paired once on the org's
--   Headsets page, then given to a learner in a class. cohort_id means "the
--   class it's with", and session_ended_at is no longer set. See 027 and 029.)
--     - net_orgs.xr_enabled: staff switch per organization (off by default).
--       While off, the class page has no Headsets tab and pairing is refused.
--     - net_xr_devices: one row per paired headset. The headset gets a
--       pairing code, an admin or instructor types it on the site, and the
--       headset is given a token. Only a SHA-256 hash of the token is kept
--       (the token itself waits in token_pickup until the headset first uses it).
--     - net_xr_turns: one row per job a learner does on a headset. The
--       headset only ever sees the learner's first name; its result waits
--       for the instructor to confirm it.
--     - Storage bucket xr-view (private): the latest picture of the virtual
--       lab for a headset the instructor is watching, overwritten in place
--       and removed when watching ends.
--   The headset talks to /api/xr/* (lib/network/xr.ts holds the rules). Like
--   every net_* table, RLS lets staff only; the app reads and writes these
--   on the server with the service role.
--
-- Additive and re-runnable. Apply AFTER 025, by pasting into the Supabase SQL
-- editor. Nothing else depends on these tables: the site runs as before if
-- this migration hasn't been applied yet (XR is treated as switched off).
-- ============================================================================

ALTER TABLE net_orgs ADD COLUMN IF NOT EXISTS xr_enabled BOOLEAN NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------------
-- Headsets. A row starts as an unpaired code (pair/start) and becomes a paired
-- headset when someone types the code on the org's Headsets page.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_xr_devices (
  id TEXT PRIMARY KEY,                                   -- random, made by /api/xr/pair/start
  code TEXT,                                             -- 6 characters, cleared once paired
  code_expires_at TIMESTAMPTZ,
  requester_hash TEXT,                                   -- hash of the asking address, for the new-code cap only
  org_id UUID REFERENCES net_orgs(id) ON DELETE CASCADE,
  cohort_id UUID REFERENCES net_cohorts(id) ON DELETE CASCADE,
  name TEXT,                                             -- "Headset 1", renamable
  token_hash TEXT,                                       -- SHA-256 of the headset's token; the token itself is never stored
  token_pickup TEXT,                                     -- the token, only until the headset's first signed call collects it
  token_expires_at TIMESTAMPTZ,
  paired_by UUID REFERENCES members(id) ON DELETE SET NULL,
  paired_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  left_at TIMESTAMPTZ,                                   -- the app said bye (closing)
  session_ended_at TIMESTAMPTZ,                          -- unused since 027 (headsets stay paired between classes)
  view_at TIMESTAMPTZ,                                   -- when the latest lab picture arrived
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_net_xr_devices_code ON net_xr_devices(code) WHERE code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_net_xr_devices_token ON net_xr_devices(token_hash) WHERE token_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_net_xr_devices_cohort ON net_xr_devices(cohort_id);
CREATE INDEX IF NOT EXISTS idx_net_xr_devices_requester ON net_xr_devices(requester_hash, created_at);
-- Re-runs over an earlier copy of this migration
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS token_pickup TEXT;

-- ---------------------------------------------------------------------------
-- Turns: one job for one learner on one headset.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_xr_turns (
  id TEXT PRIMARY KEY,                                   -- random; the headset sees it
  device_id TEXT REFERENCES net_xr_devices(id) ON DELETE SET NULL,
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  cohort_id UUID NOT NULL REFERENCES net_cohorts(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,                              -- the greeting on the headset; nothing else about the learner goes there
  module TEXT NOT NULL,
  stage INTEGER NOT NULL DEFAULT 2 CHECK (stage BETWEEN 1 AND 3),
  theme TEXT NOT NULL DEFAULT 'ember' CHECK (theme IN ('ember', 'orbit')),
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'awaiting_confirmation', 'confirmed', 'discarded', 'interrupted', 'stopped')),
  control TEXT NOT NULL DEFAULT 'run' CHECK (control IN ('run', 'pause', 'stop')),
  end_reason TEXT,
  paused_at TIMESTAMPTZ,
  paused_seconds INTEGER NOT NULL DEFAULT 0,
  stop_at TIMESTAMPTZ,
  watch BOOLEAN NOT NULL DEFAULT false,
  watch_until TIMESTAMPTZ,
  view_fetched_at TIMESTAMPTZ,
  watch_end_reason TEXT,
  done BOOLEAN,
  errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  hints_used INTEGER CHECK (hints_used IS NULL OR hints_used >= 0),
  seconds INTEGER CHECK (seconds IS NULL OR (seconds >= 0 AND seconds <= 86400)),
  result_at TIMESTAMPTZ,
  started_by UUID REFERENCES members(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  confirmed_by UUID REFERENCES members(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- One running job per headset, enforced by the database (two clicks can't start two).
CREATE UNIQUE INDEX IF NOT EXISTS idx_net_xr_turns_one_running
  ON net_xr_turns(device_id) WHERE status = 'in_progress' AND device_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_net_xr_turns_cohort ON net_xr_turns(cohort_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_net_xr_turns_enrollment ON net_xr_turns(enrollment_id);

-- ---------------------------------------------------------------------------
-- Watch pictures: private, JPEG only, small.
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('xr-view', 'xr-view', false, 409600, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- updated_at triggers and staff-only RLS, as for every net_* table.
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['net_xr_devices', 'net_xr_turns'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s '
      'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;
