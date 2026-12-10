-- ============================================================================
-- Migration 029: headsets ready for a real class
-- Description:
--   - A headset that restarts shows a new pairing code. Pairing it "as the
--     headset it replaces" now carries everything over in one step
--     (net_xr_take_over): its name, the class and learner it's with, and a
--     running job, which keeps going on the new pairing. Its jobs move with
--     it, so a result still on the way is accepted.
--       net_xr_devices.replaced_device_id  the headset this one took over
--       net_xr_turns.previous_device_id    the headset a job started on
--       net_xr_turns.result_late           'reconnected' | 'after_end': the
--                                          result came after a re-pair, or
--                                          after the job had already ended
--   - net_xr_devices.returned_at / returned_cohort_id: when and from which
--     class a headset was last handed back (Give out picks it first).
--   - net_xr_turns.watched_by: who pressed Watch (another instructor sees
--     "Watched by <first name>" rather than being switched off).
--   - net_xr_class_summary(class): per learner, confirmed jobs, finished,
--     waiting to confirm, and the latest result, counted in the database so
--     nothing is dropped by a list limit. Read only by the server.
--
-- Additive and re-runnable. Apply AFTER 028, by pasting into the Supabase SQL
-- editor, and BEFORE deploying the code that uses it. Like every net_* table,
-- RLS lets staff only; the app uses the service role on the server.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS replaced_device_id TEXT;
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS returned_at TIMESTAMPTZ;
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS returned_cohort_id UUID REFERENCES net_cohorts(id) ON DELETE SET NULL;

ALTER TABLE net_xr_turns ADD COLUMN IF NOT EXISTS previous_device_id TEXT;
ALTER TABLE net_xr_turns ADD COLUMN IF NOT EXISTS result_late TEXT;
ALTER TABLE net_xr_turns ADD COLUMN IF NOT EXISTS watched_by UUID REFERENCES members(id) ON DELETE SET NULL;
DO $$ BEGIN
  ALTER TABLE net_xr_turns ADD CONSTRAINT net_xr_turns_result_late_chk
    CHECK (result_late IS NULL OR result_late IN ('reconnected', 'after_end'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- The headset polls ask "anything running in this org?" and the class tab
-- counts per learner.
CREATE INDEX IF NOT EXISTS idx_net_xr_turns_running
  ON net_xr_turns(org_id) WHERE status = 'in_progress';
CREATE INDEX IF NOT EXISTS idx_net_xr_turns_cohort_learner
  ON net_xr_turns(cohort_id, enrollment_id, status);
CREATE INDEX IF NOT EXISTS idx_net_xr_turns_device ON net_xr_turns(device_id);

-- ---------------------------------------------------------------------------
-- Pairing again as the headset it replaces: one transaction, so a page
-- reading in between never sees the job without its headset.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION net_xr_take_over(p_old TEXT, p_new TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY INVOKER
AS $$
DECLARE o net_xr_devices%ROWTYPE;
BEGIN
  SELECT * INTO o FROM net_xr_devices WHERE id = p_old FOR UPDATE;
  IF NOT FOUND OR p_old = p_new THEN RETURN; END IF;
  -- A learner holds one headset at a time (unique index), so let go first.
  UPDATE net_xr_devices
     SET assigned_enrollment_id = NULL, assigned_at = NULL, assigned_by = NULL, cohort_id = NULL
   WHERE id = p_old;
  UPDATE net_xr_devices
     SET name = o.name,
         cohort_id = o.cohort_id,
         assigned_enrollment_id = o.assigned_enrollment_id,
         assigned_at = o.assigned_at,
         assigned_by = o.assigned_by,
         returned_at = o.returned_at,
         returned_cohort_id = o.returned_cohort_id,
         replaced_device_id = p_old
   WHERE id = p_new AND org_id = o.org_id;
  UPDATE net_xr_turns
     SET device_id = p_new, previous_device_id = COALESCE(previous_device_id, p_old)
   WHERE device_id = p_old;
  DELETE FROM net_xr_devices WHERE id = p_old;
END $$;
REVOKE ALL ON FUNCTION net_xr_take_over(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION net_xr_take_over(TEXT, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- Per-learner headset summary for one class
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION net_xr_class_summary(p_cohort UUID)
RETURNS TABLE (
  enrollment_id UUID, jobs BIGINT, finished BIGINT, waiting BIGINT,
  last_done BOOLEAN, last_errors JSONB, last_hints INTEGER, last_seconds INTEGER, last_at TIMESTAMPTZ
)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT s.enrollment_id, s.jobs, s.finished, s.waiting,
         l.done, l.errors, l.hints_used, l.seconds, l.result_at
    FROM (
      SELECT t.enrollment_id,
             COUNT(*) FILTER (WHERE t.status = 'confirmed') AS jobs,
             COUNT(*) FILTER (WHERE t.status = 'confirmed' AND t.done) AS finished,
             COUNT(*) FILTER (WHERE t.status = 'awaiting_confirmation') AS waiting
        FROM net_xr_turns t
       WHERE t.cohort_id = p_cohort AND t.status IN ('confirmed', 'awaiting_confirmation')
       GROUP BY t.enrollment_id
    ) s
    LEFT JOIN LATERAL (
      SELECT t.done, t.errors, t.hints_used, t.seconds, t.result_at
        FROM net_xr_turns t
       WHERE t.cohort_id = p_cohort AND t.enrollment_id = s.enrollment_id
         AND t.status IN ('confirmed', 'awaiting_confirmation') AND t.result_at IS NOT NULL
       ORDER BY t.result_at DESC
       LIMIT 1
    ) l ON true
$$;
REVOKE ALL ON FUNCTION net_xr_class_summary(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION net_xr_class_summary(UUID) TO service_role;

-- ---------------------------------------------------------------------------
-- Staff-only RLS stays on (as set in 026; repeated so this file stands alone).
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['net_xr_devices', 'net_xr_turns'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;
