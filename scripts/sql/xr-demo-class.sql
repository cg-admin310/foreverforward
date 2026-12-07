-- Demo test class for Forever Forward: one learner (father) and one demo
-- instructor in The Father Forward Project, with XR practice switched on.
--
-- Before running:
--   1. Migration 027 is applied.
--   2. Two logins exist in Supabase > Authentication > Users > Add user
--      ("Auto Confirm User" ticked), with the emails below. The password is
--      typed there by a person, never stored in this file.
--
-- Re-runnable: it only adds what's missing. The class is marked as a test,
-- so it stays out of outcome reports and funder numbers.

DO $$
DECLARE
  v_org      uuid := 'c508cbab-6aa6-47ed-ad26-9ba17b1e3937';  -- Forever Forward (host)
  v_offering uuid := '071c0a57-f31b-4188-80d8-6a38ff5203ea';  -- The Father Forward Project
  v_learner_email    text := 'thomas.tester@4everforward.net';
  v_learner_name     text := 'Thomas Tester';
  v_instructor_email text := 'milton.demo@4everforward.net';
  v_instructor_name  text := 'Demo Instructor';  -- set the instructor's name when you run it
  v_class_name       text := 'Father Forward demo class (test)';
  v_learner uuid;
  v_instructor uuid;
  v_class uuid;
  v_version text;
BEGIN
  SELECT id INTO v_learner FROM auth.users WHERE lower(email) = v_learner_email;
  SELECT id INTO v_instructor FROM auth.users WHERE lower(email) = v_instructor_email;
  IF v_learner IS NULL OR v_instructor IS NULL THEN
    RAISE EXCEPTION 'Create both logins in Authentication first (% and %).', v_learner_email, v_instructor_email;
  END IF;

  -- Member rows (id = login id).
  INSERT INTO members (id, email, full_name, kind)
  VALUES (v_learner, v_learner_email, v_learner_name, 'father')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, kind = EXCLUDED.kind;
  INSERT INTO members (id, email, full_name, kind)
  VALUES (v_instructor, v_instructor_email, v_instructor_name, 'other')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

  -- Org roles.
  INSERT INTO net_org_members (org_id, member_id, role, status)
  VALUES (v_org, v_instructor, 'instructor', 'active')
  ON CONFLICT (org_id, member_id) DO UPDATE SET role = 'instructor', status = 'active';
  INSERT INTO net_org_members (org_id, member_id, role, status)
  VALUES (v_org, v_learner, 'member', 'active')
  ON CONFLICT (org_id, member_id) DO UPDATE SET status = 'active';

  -- The test class.
  SELECT id INTO v_class FROM net_cohorts WHERE offering_id = v_offering AND name = v_class_name;
  IF v_class IS NULL THEN
    SELECT c.version INTO v_version FROM net_offerings f JOIN net_courses c ON c.id = f.course_id WHERE f.id = v_offering;
    INSERT INTO net_cohorts (offering_id, org_id, name, instructor_id, starts_on, status, is_test, course_version)
    VALUES (v_offering, v_org, v_class_name, v_instructor, current_date, 'active', true, v_version)
    RETURNING id INTO v_class;
  ELSE
    UPDATE net_cohorts SET instructor_id = v_instructor, status = 'active', is_test = true WHERE id = v_class;
  END IF;

  -- Enroll the learner in that class.
  INSERT INTO net_enrollments (offering_id, org_id, member_id, access, cohort_id)
  VALUES (v_offering, v_org, v_learner, 'active', v_class)
  ON CONFLICT (offering_id, member_id) DO UPDATE SET cohort_id = v_class, access = 'active';

  -- Headsets on for the Forever Forward org.
  UPDATE net_orgs SET xr_enabled = true WHERE id = v_org;

  RAISE NOTICE 'Class % ready: learner %, instructor %', v_class, v_learner, v_instructor;
END $$;

-- Check
SELECT k.name, k.is_test, k.status, m.full_name AS instructor,
       (SELECT count(*) FROM net_enrollments e WHERE e.cohort_id = k.id) AS learners,
       (SELECT xr_enabled FROM net_orgs WHERE id = k.org_id) AS xr_on
FROM net_cohorts k LEFT JOIN members m ON m.id = k.instructor_id
WHERE k.name = 'Father Forward demo class (test)';
