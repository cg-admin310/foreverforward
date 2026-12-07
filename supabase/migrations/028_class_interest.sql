-- 028: interest before sign-up.
--
-- 1. Organizations asking to join the network say who should lead their
--    classes (their own staff, or a Forever Forward instructor), which courses
--    they want, and whether they're interested in headset practice.
-- 2. A waiting list for classes: while self sign-up is closed, people say
--    they're interested in a course's next class (whose date may still be "to
--    be announced"), and the org's admins and instructors add them to a class.
--
-- Additive and re-runnable. RLS on, staff-only policy; the service role on the
-- server does the work, like every other net_* table.

ALTER TABLE net_org_requests ADD COLUMN IF NOT EXISTS lead_preference TEXT
  CHECK (lead_preference IN ('own', 'forever_forward', 'not_sure'));
ALTER TABLE net_org_requests ADD COLUMN IF NOT EXISTS courses TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE net_org_requests ADD COLUMN IF NOT EXISTS wants_headsets BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS net_interest (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  offering_id UUID NOT NULL REFERENCES net_offerings(id) ON DELETE CASCADE,
  cohort_id UUID REFERENCES net_cohorts(id) ON DELETE SET NULL,   -- a specific upcoming class, or any
  full_name TEXT NOT NULL,                -- the person filling it in (a parent, for a teen)
  email TEXT NOT NULL,
  phone TEXT,
  for_teen BOOLEAN NOT NULL DEFAULT false,
  learner_first_name TEXT,                -- the teen's first name, when a parent fills it in
  note TEXT,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'added', 'removed')),
  enrollment_id UUID REFERENCES net_enrollments(id) ON DELETE SET NULL,
  handled_by UUID REFERENCES members(id) ON DELETE SET NULL,
  handled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_interest_org ON net_interest(org_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_net_interest_offering ON net_interest(offering_id);
CREATE INDEX IF NOT EXISTS idx_net_interest_cohort ON net_interest(cohort_id);
CREATE INDEX IF NOT EXISTS idx_net_interest_email ON net_interest(lower(email));
CREATE INDEX IF NOT EXISTS idx_net_interest_enrollment ON net_interest(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_net_interest_handled_by ON net_interest(handled_by);

DO $$
DECLARE t TEXT := 'net_interest';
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
ALTER TABLE net_interest ENABLE ROW LEVEL SECURITY;
