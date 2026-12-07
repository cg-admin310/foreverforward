-- ============================================================================
-- Migration 027: org headsets, the headset agreement, instructor overrides,
--   and test classes
-- Description:
--   - Headsets belong to an organization. One is paired once (it keeps its
--     pairing across classes), then assigned to a learner in a class and
--     handed back after. net_xr_devices gets assigned_enrollment_id and
--     friends; cohort_id now means "the class it's assigned in".
--   - net_xr_agreements: a learner signs the headset-use agreement before a
--     headset can be assigned to them.
--   - net_item_completions.passed_by: set when an instructor passes a step
--     for a learner (rather than the learner finishing it).
--   - net_cohorts.is_test: a test class. Its learners are left out of the
--     outcome reports (net_outcome_scope), unless that class is the report.
--
-- Additive and re-runnable. Apply AFTER 026, by pasting into the Supabase SQL
-- editor. Apply it BEFORE deploying the code that uses it.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Test classes
-- ---------------------------------------------------------------------------
ALTER TABLE net_cohorts ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false;

-- Same as 022's version, plus: learners in a test class are left out unless
-- the report is for that class itself.
CREATE OR REPLACE FUNCTION net_outcome_scope(
  p_org UUID, p_course UUID, p_offering UUID, p_cohort UUID, p_from DATE, p_to DATE
) RETURNS TABLE (
  enrollment_id UUID, member_id UUID, org_id UUID, offering_id UUID, course_id UUID, cohort_id UUID,
  access TEXT, status TEXT, enrolled_at TIMESTAMPTZ, completed_at TIMESTAMPTZ, last_activity_at TIMESTAMPTZ,
  enrolled_in_range BOOLEAN, completed_in_range BOOLEAN
)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT e.id, e.member_id, e.org_id, e.offering_id, o.course_id, e.cohort_id,
         e.access, e.status, e.created_at, e.completed_at, e.last_activity_at,
         (p_from IS NULL OR net_utc_day(e.created_at) >= p_from)
           AND (p_to IS NULL OR net_utc_day(e.created_at) <= p_to),
         e.status = 'completed' AND (
           (p_from IS NULL AND p_to IS NULL)
           OR (e.completed_at IS NOT NULL
               AND (p_from IS NULL OR net_utc_day(e.completed_at) >= p_from)
               AND (p_to IS NULL OR net_utc_day(e.completed_at) <= p_to))
         )
    FROM net_enrollments e
    JOIN net_offerings o ON o.id = e.offering_id
   WHERE (p_org IS NULL OR e.org_id = p_org)
     AND (p_course IS NULL OR o.course_id = p_course)
     AND (p_offering IS NULL OR e.offering_id = p_offering)
     AND (p_cohort IS NULL OR e.cohort_id = p_cohort)
     AND (p_to IS NULL OR net_utc_day(e.created_at) <= p_to)
     AND (p_from IS NULL OR e.status <> 'completed' OR e.completed_at IS NULL
          OR net_utc_day(e.completed_at) >= p_from)
     AND (p_cohort IS NOT NULL OR e.cohort_id IS NULL
          OR NOT EXISTS (SELECT 1 FROM net_cohorts c WHERE c.id = e.cohort_id AND c.is_test))
$$;
REVOKE ALL ON FUNCTION net_outcome_scope(UUID, UUID, UUID, UUID, DATE, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION net_outcome_scope(UUID, UUID, UUID, UUID, DATE, DATE) TO service_role;

-- ---------------------------------------------------------------------------
-- Steps an instructor passed for a learner
-- ---------------------------------------------------------------------------
ALTER TABLE net_item_completions ADD COLUMN IF NOT EXISTS passed_by UUID REFERENCES members(id) ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- Org headsets, assigned to a learner in a class
-- ---------------------------------------------------------------------------
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS assigned_enrollment_id UUID REFERENCES net_enrollments(id) ON DELETE SET NULL;
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ;
ALTER TABLE net_xr_devices ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES members(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_net_xr_devices_org ON net_xr_devices(org_id);
-- A learner holds at most one headset at a time.
CREATE UNIQUE INDEX IF NOT EXISTS idx_net_xr_devices_one_per_learner
  ON net_xr_devices(assigned_enrollment_id) WHERE assigned_enrollment_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- The headset-use agreement, signed by the learner
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS net_xr_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  version TEXT NOT NULL,                  -- which wording they agreed to (lib/network/xr.ts XR_AGREEMENT_VERSION)
  signed_name TEXT NOT NULL,              -- the name they typed
  agreed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id, version)
);
CREATE INDEX IF NOT EXISTS idx_net_xr_agreements_member ON net_xr_agreements(member_id);

DO $$
DECLARE t TEXT := 'net_xr_agreements';
BEGIN
  EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
  EXECUTE format(
    'CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s '
    'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
  EXECUTE format(
    'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
    'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
END $$;
ALTER TABLE net_xr_agreements ENABLE ROW LEVEL SECURITY;
