-- ============================================================================
-- Migration 031: a certificate that proves something
-- Description:
--   - net_courses.hands_on_check: the course's live hands-on check (title,
--     intro, tasks), from the seed content. NULL when the course has none.
--   - net_hands_on_checks: one row per learner per hands-on task, marked
--     passed or not yet by an instructor of the class (or an org admin), with
--     who marked it and when. A learner passed the check when every task of
--     the course's check is passed.
--   - net_item_completions.lab_result: how a lab step was done.
--       'finished'  the learner finished the lab's checklist (or challenge)
--       'skipped'   the learner pressed "Skip for now" (the step still counts
--                   toward progress, so nobody gets stuck)
--       'headset'   a Proving Grounds headset job for this lab, confirmed by
--                   an instructor, counted it as finished
--       'passed'    an instructor passed the step for the learner
--     NULL: recorded before this column existed (treated as finished, since
--     nothing was kept to tell). Backfilled below where the record allows.
--   - net_interest.kind / member_id: the waiting list table also holds
--     "I want the next step" requests from learners who finished a course
--     (kind 'next_step'; enrollment_id is the finished enrollment and
--     cohort_id the class they finished in). Existing rows are kind 'class'.
--   - net_outcome_practice(...): per report scope, headset jobs confirmed,
--     hands-on checks passed, labs finished and skipped, and next-step asks.
--
-- Certificates keep their existing code (FF-XXXX-XXXX-XXXX, 12 random hex
-- characters from a cryptographic source) as the public verify code: it is
-- already unique, printed on the certificate and not guessable, so no new
-- column is needed.
--
-- Additive and re-runnable. Apply AFTER 030, by pasting into the Supabase SQL
-- editor, and BEFORE deploying the code that uses it (the code keeps working
-- without it, with the new parts switched off). Like every net_* table, RLS
-- lets staff only; the app uses the service role on the server.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Courses: the hands-on check
-- ---------------------------------------------------------------------------
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS hands_on_check JSONB;

-- ---------------------------------------------------------------------------
-- Labs: finished, skipped, by headset, or passed by an instructor
-- ---------------------------------------------------------------------------
ALTER TABLE net_item_completions ADD COLUMN IF NOT EXISTS lab_result TEXT;
DO $$ BEGIN
  ALTER TABLE net_item_completions ADD CONSTRAINT net_item_completions_lab_result_chk
    CHECK (lab_result IS NULL OR lab_result IN ('finished', 'skipped', 'headset', 'passed'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Backfill what the record can tell, only where nothing is set yet:
--   an instructor passed it -> 'passed';
--   a game-mode course pays a lab's points only when it was finished, so a
--   'step:<item>' points row means finished and its absence means skipped.
UPDATE net_item_completions c
   SET lab_result = 'passed'
  FROM net_course_items i
 WHERE i.id = c.item_id AND i.kind = 'interactive'
   AND c.lab_result IS NULL AND c.passed_by IS NOT NULL;

UPDATE net_item_completions c
   SET lab_result = CASE
         WHEN EXISTS (
           SELECT 1 FROM net_xp_events x
            WHERE x.enrollment_id = c.enrollment_id AND x.reason = 'step:' || c.item_id::text
         ) THEN 'finished'
         ELSE 'skipped'
       END
  FROM net_course_items i
  JOIN net_courses co ON co.id = i.course_id
 WHERE i.id = c.item_id AND i.kind = 'interactive' AND co.game_mode
   AND c.lab_result IS NULL;

-- ---------------------------------------------------------------------------
-- The hands-on check, per learner and task
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_hands_on_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  cohort_id UUID REFERENCES net_cohorts(id) ON DELETE SET NULL,
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  passed BOOLEAN NOT NULL,
  checked_by UUID REFERENCES members(id) ON DELETE SET NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id, task_key)
);
CREATE INDEX IF NOT EXISTS idx_net_hands_on_checks_cohort ON net_hands_on_checks(cohort_id);
CREATE INDEX IF NOT EXISTS idx_net_hands_on_checks_org ON net_hands_on_checks(org_id);
CREATE INDEX IF NOT EXISTS idx_net_hands_on_checks_checked_by ON net_hands_on_checks(checked_by);

-- ---------------------------------------------------------------------------
-- "I want the next step", kept with the waiting list
-- ---------------------------------------------------------------------------
ALTER TABLE net_interest ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'class';
ALTER TABLE net_interest ADD COLUMN IF NOT EXISTS member_id UUID REFERENCES members(id) ON DELETE SET NULL;
DO $$ BEGIN
  ALTER TABLE net_interest ADD CONSTRAINT net_interest_kind_chk CHECK (kind IN ('class', 'next_step'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_net_interest_kind ON net_interest(org_id, kind, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_net_interest_member ON net_interest(member_id);
-- One next-step request per finished enrollment.
CREATE UNIQUE INDEX IF NOT EXISTS idx_net_interest_next_step_once
  ON net_interest(enrollment_id) WHERE kind = 'next_step';

-- Headset jobs per learner (the certificate and the verify page count them).
CREATE INDEX IF NOT EXISTS idx_net_xr_turns_enrollment_status ON net_xr_turns(enrollment_id, status);

-- ---------------------------------------------------------------------------
-- Outcomes: practice and proof, over the same learners as net_outcomes()
-- ---------------------------------------------------------------------------
--   headsetJobs: confirmed headset jobs the learner finished.
--   headsetLearners: learners with at least one.
--   handsOnOffered: learners whose course has a hands-on check.
--   handsOnPassed: of those, learners with every task of the check passed.
--   labsTotal: lab steps in each learner's course, added up.
--   labsFinished: labs finished (by the learner, a headset job, an
--     instructor's pass, or before skips were recorded).
--   labsSkipped: labs the learner skipped and hasn't finished since.
--   nextStepAsked: learners who asked for the next step.
CREATE OR REPLACE FUNCTION net_outcome_practice(
  p_org UUID, p_course UUID, p_offering UUID, p_cohort UUID, p_from DATE, p_to DATE
) RETURNS JSONB
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  WITH s AS (
    SELECT * FROM net_outcome_scope(p_org, p_course, p_offering, p_cohort, p_from, p_to)
  ),
  jobs AS (
    SELECT t.enrollment_id, COUNT(*) AS n
      FROM net_xr_turns t
      JOIN s ON s.enrollment_id = t.enrollment_id
     WHERE t.status = 'confirmed' AND t.done IS TRUE
     GROUP BY t.enrollment_id
  ),
  checks AS (
    SELECT s.enrollment_id,
           (SELECT COUNT(*) FROM jsonb_array_elements(co.hands_on_check -> 'tasks') task) AS tasks,
           (SELECT COUNT(*)
              FROM jsonb_array_elements(co.hands_on_check -> 'tasks') task
              JOIN net_hands_on_checks h
                ON h.enrollment_id = s.enrollment_id AND h.task_key = task ->> 'key' AND h.passed) AS passed
      FROM s
      JOIN net_courses co ON co.id = s.course_id
     WHERE jsonb_typeof(co.hands_on_check -> 'tasks') = 'array'
  ),
  labs AS (
    SELECT s.enrollment_id,
           COUNT(i.id) AS total,
           COUNT(i.id) FILTER (WHERE c.item_id IS NOT NULL AND COALESCE(c.lab_result, 'finished') <> 'skipped') AS finished,
           COUNT(i.id) FILTER (WHERE c.lab_result = 'skipped') AS skipped
      FROM s
      JOIN net_course_items i ON i.course_id = s.course_id AND i.kind = 'interactive'
      LEFT JOIN net_item_completions c ON c.enrollment_id = s.enrollment_id AND c.item_id = i.id
     GROUP BY s.enrollment_id
  ),
  asks AS (
    SELECT DISTINCT n.enrollment_id
      FROM net_interest n
      JOIN s ON s.enrollment_id = n.enrollment_id
     WHERE n.kind = 'next_step' AND n.status <> 'removed'
  )
  SELECT jsonb_build_object(
    'headsetJobs', COALESCE((SELECT SUM(n) FROM jobs), 0),
    'headsetLearners', (SELECT COUNT(*) FROM jobs),
    'handsOnOffered', (SELECT COUNT(*) FROM checks WHERE tasks > 0),
    'handsOnPassed', (SELECT COUNT(*) FROM checks WHERE tasks > 0 AND passed >= tasks),
    'labsTotal', COALESCE((SELECT SUM(total) FROM labs), 0),
    'labsFinished', COALESCE((SELECT SUM(finished) FROM labs), 0),
    'labsSkipped', COALESCE((SELECT SUM(skipped) FROM labs), 0),
    'nextStepAsked', (SELECT COUNT(*) FROM asks)
  )
$$;
REVOKE ALL ON FUNCTION net_outcome_practice(UUID, UUID, UUID, UUID, DATE, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION net_outcome_practice(UUID, UUID, UUID, UUID, DATE, DATE) TO service_role;

-- ---------------------------------------------------------------------------
-- updated_at trigger, and staff-only RLS (repeated for the tables this file
-- touches, so it stands alone).
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  EXECUTE 'DROP TRIGGER IF EXISTS set_updated_at_net_hands_on_checks ON net_hands_on_checks;';
  EXECUTE 'CREATE TRIGGER set_updated_at_net_hands_on_checks BEFORE UPDATE ON net_hands_on_checks '
          'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();';

  FOREACH t IN ARRAY ARRAY['net_hands_on_checks', 'net_item_completions', 'net_interest'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;
