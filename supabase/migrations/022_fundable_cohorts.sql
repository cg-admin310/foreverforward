-- ============================================================================
-- 022: Fundable cohorts
--   - learner error log: saves that failed, lessons that didn't load and
--     interactives that crashed in a member's browser, so staff can see them
--     (net_client_errors)
--   - objectives, hours and a facilitator guide on every chapter; alignment,
--     version, changelog and a public syllabus switch on every course; stable
--     keys and a glossary on lessons; stable keys and an objective on
--     questions; per-objective scores and time on attempts
--   - classes: cohorts inside an offering, sessions tied to a cohort and to
--     chapters, and attendance (net_cohorts, net_attendance)
--   - evidence: one dated row per finished step (net_item_completions) and
--     net_complete_item(), which records a step in one go
--   - optional people data: demographics with consent, end-of-course survey,
--     30 and 90 day follow-ups, "was this step clear" feedback, requests from
--     organizations that want to join, facilitator training and reminders
--     (net_member_demographics, net_surveys, net_followups,
--     net_step_feedback, net_org_requests)
--   - certificates: the course, contact hours and an alignment note
-- Everything added here is nullable or has a default, so the app keeps working
-- before any of it is filled in.
-- Additive and re-runnable. Apply AFTER 021, by pasting into the Supabase SQL
-- editor. Re-paste the whole file after each update.
-- ============================================================================

-- Learner error log ------------------------------------------------------------
-- Written by reportClientError() (lib/actions/network/errors.ts) with the
-- service role. Nothing here is needed for a course to work: every reference
-- is nullable and survives the member, org or enrollment being deleted.
CREATE TABLE IF NOT EXISTS net_client_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  org_id UUID REFERENCES net_orgs(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES net_enrollments(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('save_failed', 'lesson_load', 'scene_crash', 'other')),
  step_key TEXT,
  message TEXT NOT NULL,
  device TEXT,
  path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_client_errors_created ON net_client_errors(created_at DESC);

-- ============================================================================
-- A. Objectives, hours, guide
-- ============================================================================

-- Chapters ---------------------------------------------------------------------
-- objectives: [{ "key": "connected.2", "text": "...", "standards": ["techplus:2.0"] }]
--   key is "<chapter seed_key>.<n>" and never changes once learners have
--   answered questions tagged with it.
-- contact_minutes: time on task when taken self-paced.
-- led_minutes: length of one instructor-led session of this chapter.
-- guide: the facilitator guide (materials, 60 and 90 minute plans, talking
--   points, debriefs, worksheet). The chapter's glossary is kept inside it, as
--   guide.glossary: [{ "term": "...", "meaning": "..." }].
ALTER TABLE net_course_modules ADD COLUMN IF NOT EXISTS objectives JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE net_course_modules ADD COLUMN IF NOT EXISTS contact_minutes INTEGER;
ALTER TABLE net_course_modules ADD COLUMN IF NOT EXISTS led_minutes INTEGER;
ALTER TABLE net_course_modules ADD COLUMN IF NOT EXISTS guide JSONB;
DO $$ BEGIN
  ALTER TABLE net_course_modules ADD CONSTRAINT net_course_modules_minutes_chk
    CHECK ((contact_minutes IS NULL OR contact_minutes >= 0) AND (led_minutes IS NULL OR led_minutes >= 0));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Courses ----------------------------------------------------------------------
-- alignment: { "credential": { "name", "note" }, "frameworks": ["techplus", ...],
--   "logicModel": { "inputs", "activities", "outputs", "outcomes" } }.
--   Wording rule: a course is "aligned to" a framework, never "approved by".
-- public_syllabus: the syllabus page can be read without signing in.
-- changelog: [{ "version": "1.1", "date": "2026-11-30", "note": "..." }]
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS alignment JSONB;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS public_syllabus BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS version TEXT;
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS changelog JSONB NOT NULL DEFAULT '[]'::jsonb;
-- Ask "Was this step clear?" after each step (answers land in net_step_feedback).
ALTER TABLE net_courses ADD COLUMN IF NOT EXISTS collect_step_feedback BOOLEAN NOT NULL DEFAULT false;

-- Lessons ----------------------------------------------------------------------
-- seed_key: the lesson's stable key in the content files, so a lesson can be
--   retitled without the seed making a second copy. NULL for lessons written
--   in the app.
-- glossary: [{ "term": "...", "meaning": "..." }]
ALTER TABLE net_lessons ADD COLUMN IF NOT EXISTS seed_key TEXT;
ALTER TABLE net_lessons ADD COLUMN IF NOT EXISTS glossary JSONB NOT NULL DEFAULT '[]'::jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS uq_net_lessons_seed_key
  ON net_lessons(org_id, seed_key) WHERE seed_key IS NOT NULL;

-- Questions --------------------------------------------------------------------
-- seed_key: "q1", "q2", ... within one lesson quiz or one course test form, so
--   a question can be reworded in place and keep its id (attempts store
--   answers by question id).
-- objective_key: the chapter objective this question checks.
ALTER TABLE net_questions ADD COLUMN IF NOT EXISTS seed_key TEXT;
ALTER TABLE net_questions ADD COLUMN IF NOT EXISTS objective_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_net_questions_course_seed_key
  ON net_questions(course_id, kind, seed_key) WHERE seed_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_net_questions_lesson_seed_key
  ON net_questions(lesson_id, seed_key) WHERE seed_key IS NOT NULL;

-- Attempts ---------------------------------------------------------------------
-- objective_scores: { "connected.2": { "score": 1, "total": 2 }, ... }
-- seconds: how long the attempt took.
ALTER TABLE net_attempts ADD COLUMN IF NOT EXISTS objective_scores JSONB;
ALTER TABLE net_attempts ADD COLUMN IF NOT EXISTS seconds INTEGER;

-- ============================================================================
-- B. Classes
-- ============================================================================

-- A cohort is one class inside an offering: its own instructor, dates and
-- join code. An offering with no cohorts works exactly as before.
-- pacing: 'open' = every chapter is available; 'by_session' = a chapter opens
--   when its session has happened.
-- course_version: the course version this class started on.
CREATE TABLE IF NOT EXISTS net_cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id UUID NOT NULL REFERENCES net_offerings(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES net_orgs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  instructor_id UUID REFERENCES members(id) ON DELETE SET NULL,
  starts_on DATE,
  ends_on DATE,
  timezone TEXT NOT NULL DEFAULT 'America/Los_Angeles',
  schedule_note TEXT,
  pacing TEXT NOT NULL DEFAULT 'open' CHECK (pacing IN ('open', 'by_session')),
  join_code TEXT UNIQUE,
  show_leaderboard BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'closed')),
  course_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_cohorts_offering ON net_cohorts(offering_id);
CREATE INDEX IF NOT EXISTS idx_net_cohorts_org ON net_cohorts(org_id);
CREATE INDEX IF NOT EXISTS idx_net_cohorts_instructor ON net_cohorts(instructor_id);

-- Deleting a cohort leaves its members enrolled in the offering.
ALTER TABLE net_enrollments ADD COLUMN IF NOT EXISTS cohort_id UUID REFERENCES net_cohorts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_net_enrollments_cohort ON net_enrollments(cohort_id);
-- When the member was last sent a "pick up where you left off" reminder.
ALTER TABLE net_enrollments ADD COLUMN IF NOT EXISTS last_reminded_at TIMESTAMPTZ;

-- A calendar event can be a session of one cohort.
-- module_ids: the chapters (net_course_modules ids) this session covers.
-- contact_minutes: instructional time to credit for attending.
ALTER TABLE net_events ADD COLUMN IF NOT EXISTS cohort_id UUID REFERENCES net_cohorts(id) ON DELETE CASCADE;
ALTER TABLE net_events ADD COLUMN IF NOT EXISTS module_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE net_events ADD COLUMN IF NOT EXISTS contact_minutes INTEGER;
CREATE INDEX IF NOT EXISTS idx_net_events_cohort ON net_events(cohort_id);

CREATE TABLE IF NOT EXISTS net_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES net_events(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('present', 'late', 'excused', 'absent')),
  minutes INTEGER,
  marked_by UUID REFERENCES members(id) ON DELETE SET NULL,
  marked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (event_id, enrollment_id)
);
CREATE INDEX IF NOT EXISTS idx_net_attendance_enrollment ON net_attendance(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_net_attendance_marked_by ON net_attendance(marked_by);

-- ============================================================================
-- C. Evidence
-- ============================================================================

-- One row per step a member has finished, with when and how long. The list on
-- net_enrollments.completed_item_ids stays the source the course player reads;
-- this table is the dated record behind it. item_id and module_id have no
-- foreign key on purpose: the record survives a step or chapter being removed.
-- completed_at is NULL for steps finished before dates were kept.
CREATE TABLE IF NOT EXISTS net_item_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  item_id UUID NOT NULL,
  module_id UUID,
  completed_at TIMESTAMPTZ,
  seconds INTEGER,
  UNIQUE (enrollment_id, item_id)
);
CREATE INDEX IF NOT EXISTS idx_net_item_completions_item ON net_item_completions(item_id);
CREATE INDEX IF NOT EXISTS idx_net_item_completions_module ON net_item_completions(module_id);

-- Marks one step done: the dated row, the id on the enrollment's list (once),
-- and the enrollment's last activity. Returns the enrollment's fresh list of
-- finished step ids. Calling it twice for the same step changes nothing but
-- last_activity_at. Runs with the caller's rights (SECURITY INVOKER) and is
-- called by server actions on the service role, after they have checked the
-- enrollment belongs to the signed-in member.
CREATE OR REPLACE FUNCTION net_complete_item(
  p_enrollment UUID,
  p_item UUID,
  p_module UUID,
  p_seconds INTEGER
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_ids JSONB;
BEGIN
  INSERT INTO net_item_completions (enrollment_id, item_id, module_id, completed_at, seconds)
  VALUES (
    p_enrollment,
    p_item,
    p_module,
    NOW(),
    CASE WHEN p_seconds IS NULL THEN NULL ELSE LEAST(GREATEST(p_seconds, 0), 1800) END
  )
  ON CONFLICT (enrollment_id, item_id) DO NOTHING;

  UPDATE net_enrollments
     SET completed_item_ids = CASE
           WHEN NOT completed_item_ids @> to_jsonb(p_item::text)
             THEN completed_item_ids || to_jsonb(p_item::text)
           ELSE completed_item_ids
         END,
         last_activity_at = NOW()
   WHERE id = p_enrollment
  RETURNING completed_item_ids INTO v_ids;

  RETURN v_ids;
END;
$$;

-- Only the service role calls it. (Row level security already stops everyone
-- but staff from writing these tables; this keeps it off the public API too.)
REVOKE ALL ON FUNCTION net_complete_item(UUID, UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION net_complete_item(UUID, UUID, UUID, INTEGER) TO service_role;

-- Backfill: a row for every step already on an enrollment's list. No date
-- (it wasn't kept), except where the member's journal answer for that step
-- has one. Safe to re-run: rows that exist are left alone.
INSERT INTO net_item_completions (enrollment_id, item_id, module_id, completed_at, seconds)
SELECT e.id, ids.item_id, i.module_id, r.completed_at, NULL::integer
FROM net_enrollments e
CROSS JOIN LATERAL (
  -- Only well-formed ids, each once, and nothing at all if the list isn't a list.
  SELECT DISTINCT x.item::uuid AS item_id
  FROM jsonb_array_elements_text(
    CASE WHEN jsonb_typeof(e.completed_item_ids) = 'array' THEN e.completed_item_ids ELSE '[]'::jsonb END
  ) AS x(item)
  WHERE x.item ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
) ids
LEFT JOIN net_course_items i ON i.id = ids.item_id
LEFT JOIN net_responses r ON r.enrollment_id = e.id AND r.item_id = ids.item_id
ON CONFLICT (enrollment_id, item_id) DO NOTHING;

-- ============================================================================
-- D. People data (all optional)
-- ============================================================================

-- An org chooses whether to ask its adult members the optional questions
-- below. Nothing extra is ever asked of anyone under 18; the server actions
-- enforce that, not this table.
ALTER TABLE net_orgs ADD COLUMN IF NOT EXISTS collect_demographics BOOLEAN NOT NULL DEFAULT false;

-- One row per member who chose to answer. Every answer is optional.
-- race_ethnicity and covered_populations are lists of option ids.
CREATE TABLE IF NOT EXISTS net_member_demographics (
  member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  zip TEXT,
  gender TEXT,
  race_ethnicity JSONB NOT NULL DEFAULT '[]'::jsonb,
  veteran TEXT,
  employment_status TEXT,
  education_level TEXT,
  covered_populations JSONB NOT NULL DEFAULT '[]'::jsonb,
  consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- End-of-course survey: one per enrollment.
-- ratings: { "<question id>": 1-5, ... }
CREATE TABLE IF NOT EXISTS net_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL UNIQUE REFERENCES net_enrollments(id) ON DELETE CASCADE,
  ratings JSONB NOT NULL DEFAULT '{}'::jsonb,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- What happened next, recorded 30 and 90 days after someone finishes.
CREATE TABLE IF NOT EXISTS net_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  checkpoint INTEGER NOT NULL CHECK (checkpoint IN (30, 90)),
  in_training BOOLEAN,
  credential TEXT,
  employed_it BOOLEAN,
  in_school BOOLEAN,
  note TEXT,
  recorded_by UUID REFERENCES members(id) ON DELETE SET NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (enrollment_id, checkpoint)
);
CREATE INDEX IF NOT EXISTS idx_net_followups_recorded_by ON net_followups(recorded_by);

-- "Was this step clear?" One answer per member per step. item_id has no
-- foreign key, so feedback survives the step being removed.
CREATE TABLE IF NOT EXISTS net_step_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES net_enrollments(id) ON DELETE CASCADE,
  item_id UUID NOT NULL,
  clear BOOLEAN NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id, item_id)
);
CREATE INDEX IF NOT EXISTS idx_net_step_feedback_item ON net_step_feedback(item_id);

-- An organization asking to join the network. Staff (users) review it;
-- org_id is filled in once the organization has been created.
CREATE TABLE IF NOT EXISTS net_org_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  about TEXT,
  audience TEXT,
  expected_learners INTEGER,
  agreed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'approved', 'declined')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  org_id UUID REFERENCES net_orgs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_net_org_requests_status ON net_org_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_net_org_requests_reviewed_by ON net_org_requests(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_net_org_requests_org ON net_org_requests(org_id);

-- Members (migration 016): when someone finished facilitator training, and
-- whether they asked for learning reminders (off unless they turn it on).
ALTER TABLE members ADD COLUMN IF NOT EXISTS facilitator_trained_at TIMESTAMPTZ;
ALTER TABLE members ADD COLUMN IF NOT EXISTS learning_reminders BOOLEAN NOT NULL DEFAULT false;

-- ============================================================================
-- E. Certificates
-- ============================================================================

-- The course a certificate was earned in (kept after the enrollment is gone),
-- the contact hours it stands for, and a one-line alignment note printed on
-- it ("Aligned to ...", never "approved by").
ALTER TABLE net_certificates ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES net_courses(id) ON DELETE SET NULL;
ALTER TABLE net_certificates ADD COLUMN IF NOT EXISTS contact_hours NUMERIC(5,1);
ALTER TABLE net_certificates ADD COLUMN IF NOT EXISTS alignment_note TEXT;
CREATE INDEX IF NOT EXISTS idx_net_certificates_course ON net_certificates(course_id);

-- Backfill the course on certificates issued before this column existed.
UPDATE net_certificates c
   SET course_id = o.course_id
  FROM net_enrollments e
  JOIN net_offerings o ON o.id = e.offering_id
 WHERE c.enrollment_id = e.id
   AND c.course_id IS NULL;

-- ============================================================================
-- updated_at triggers + RLS
-- ============================================================================
-- Staff-only RLS, like every other network table. Members reach these through
-- server actions that check access first.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['net_cohorts', 'net_member_demographics'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s '
      'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  END LOOP;

  FOREACH t IN ARRAY ARRAY[
    'net_client_errors', 'net_cohorts', 'net_attendance', 'net_item_completions',
    'net_member_demographics', 'net_surveys', 'net_followups', 'net_step_feedback',
    'net_org_requests'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff manage %1$s" ON %1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Staff manage %1$s" ON %1$I FOR ALL TO authenticated '
      'USING (is_case_worker_or_higher()) WITH CHECK (is_case_worker_or_higher());', t);
  END LOOP;
END $$;

-- ============================================================================
-- F. Outcomes reports (lib/network/outcomes-core.ts)
-- ============================================================================
-- The numbers behind the outcomes page, its CSV and its one-page PDF, worked
-- out in the database so a report over thousands of learners is one call.
-- Every function takes the same filters, any of which can be NULL:
--   p_org       an organization        p_course   a course (in any org)
--   p_offering  one org's offering     p_cohort   one class
--   p_from/p_to a date range (UTC days, both ends included)
--
-- "Learners in this report" (one row per enrollment, so someone in two
-- courses counts in each): enrollments matching the filters that signed up on
-- or before p_to and had not finished before p_from. With no dates, every
-- enrollment, including anyone waiting for a paid course to open.
--
-- Read only, SECURITY INVOKER, and callable only by the service role: server
-- code checks who is asking before it calls them. Re-runnable: each function
-- is dropped and made again.

DROP FUNCTION IF EXISTS net_outcomes(UUID, UUID, UUID, UUID, DATE, DATE);
DROP FUNCTION IF EXISTS net_outcomes_breakdown(UUID, UUID, UUID, UUID, DATE, DATE);
DROP FUNCTION IF EXISTS net_outcome_comments(UUID, UUID, UUID, UUID, DATE, DATE, INTEGER);
DROP FUNCTION IF EXISTS net_outcome_learners(UUID, UUID, UUID, UUID, DATE, DATE, BOOLEAN);
DROP FUNCTION IF EXISTS net_outcome_scope(UUID, UUID, UUID, UUID, DATE, DATE);
DROP FUNCTION IF EXISTS net_step_feedback_report(UUID);
DROP FUNCTION IF EXISTS net_step_feedback_comments(UUID, INTEGER);
DROP FUNCTION IF EXISTS net_objective_pct(JSONB);
DROP FUNCTION IF EXISTS net_suppress(BIGINT);
DROP FUNCTION IF EXISTS net_utc_day(TIMESTAMPTZ);

-- A timestamp's day in UTC (certificates and reports use UTC days).
CREATE FUNCTION net_utc_day(t TIMESTAMPTZ) RETURNS DATE
LANGUAGE sql IMMUTABLE
AS $$ SELECT (t AT TIME ZONE 'UTC')::date $$;

-- Small-number rule: a count of 1 to 4 comes back as NULL, which reports
-- show as "fewer than 5". Zero stays zero.
CREATE FUNCTION net_suppress(n BIGINT) RETURNS BIGINT
LANGUAGE sql IMMUTABLE
AS $$ SELECT CASE WHEN n BETWEEN 1 AND 4 THEN NULL ELSE n END $$;

-- Percent right on one objective, from { "score": 1, "total": 2 }. NULL when
-- the value is missing or malformed, so one bad row can't break a report.
CREATE FUNCTION net_objective_pct(v JSONB) RETURNS NUMERIC
LANGUAGE sql IMMUTABLE
AS $$
  -- Nested CASE so the casts only run once the types are known to be numbers.
  SELECT CASE
    WHEN jsonb_typeof(v) = 'object'
     AND jsonb_typeof(v -> 'score') = 'number'
     AND jsonb_typeof(v -> 'total') = 'number'
    THEN CASE WHEN (v ->> 'total')::numeric > 0
              THEN LEAST(GREATEST((v ->> 'score')::numeric / (v ->> 'total')::numeric, 0), 1) * 100 END
  END
$$;

-- The learners in a report (see above), with whether each one signed up and
-- finished inside the date range. A finished enrollment with no completion
-- date (finished before dates were kept) is kept in, but only counts as
-- "completed" when there is no date range.
CREATE FUNCTION net_outcome_scope(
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
$$;

-- One row per learner in the report, with every per-learner measure. The CSV
-- is these rows; net_outcomes() adds them up, so the two always agree.
--   pre_pct / post_pct: the first pre-test and the first post-test with any
--     questions (each is meant to be taken once).
--   final_*: every final exam attempt; best percent; passed if any passed.
--   final_objectives: per-objective scores on the latest final attempt.
--   attended_minutes: present or late at a session that started in the date
--     range; the minutes marked, or the session's contact minutes when blank.
--   task_seconds: dated step completions in the range (each step is already
--     capped at 30 minutes) plus test attempts in the range (each capped at an
--     hour). Steps with no date are counted in undated_steps instead.
--   age_years: age on the day they signed up, from members.date_of_birth.
--   is_adult: 18 or older today, with a birth date on file.
--   survey_comment: only when p_comments is true AND the learner was 18 or
--     older when they answered. Otherwise NULL.
CREATE FUNCTION net_outcome_learners(
  p_org UUID, p_course UUID, p_offering UUID, p_cohort UUID, p_from DATE, p_to DATE,
  p_comments BOOLEAN DEFAULT false
) RETURNS TABLE (
  enrollment_id UUID, member_id UUID, org_id UUID, offering_id UUID, course_id UUID, cohort_id UUID,
  access TEXT, status TEXT, enrolled_at TIMESTAMPTZ, completed_at TIMESTAMPTZ, last_activity_at TIMESTAMPTZ,
  enrolled_in_range BOOLEAN, completed_in_range BOOLEAN, active30 BOOLEAN,
  age_years INTEGER, is_adult BOOLEAN,
  certificate_code TEXT, certificate_in_range BOOLEAN,
  pre_pct NUMERIC, post_pct NUMERIC, pre_at TIMESTAMPTZ, post_at TIMESTAMPTZ,
  pre_objectives JSONB, post_objectives JSONB,
  final_attempts INTEGER, final_passed BOOLEAN, final_best_pct NUMERIC, final_objectives JSONB,
  attended_minutes INTEGER, sessions_attended INTEGER,
  task_seconds BIGINT, undated_steps INTEGER,
  survey_answered BOOLEAN, survey_comment TEXT,
  fu30 JSONB, fu90 JSONB
)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT s.enrollment_id, s.member_id, s.org_id, s.offering_id, s.course_id, s.cohort_id,
         s.access, s.status, s.enrolled_at, s.completed_at, s.last_activity_at,
         s.enrolled_in_range, s.completed_in_range,
         COALESCE(s.last_activity_at >= NOW() - INTERVAL '30 days', false),
         CASE WHEN m.date_of_birth IS NULL THEN NULL
              ELSE date_part('year', age(net_utc_day(s.enrolled_at)::timestamp, m.date_of_birth::timestamp))::int END,
         COALESCE(m.date_of_birth <= (CURRENT_DATE - INTERVAL '18 years')::date, false),
         cert.code,
         cert.code IS NOT NULL
           AND (p_from IS NULL OR net_utc_day(cert.issued_at) >= p_from)
           AND (p_to IS NULL OR net_utc_day(cert.issued_at) <= p_to),
         pre.pct, post.pct, pre.created_at, post.created_at,
         pre.objective_scores, post.objective_scores,
         fin.attempts, fin.passed, fin.best, fin_last.objective_scores,
         att.minutes, att.sessions,
         tot.secs + ats.secs, tot.undated,
         sv.id IS NOT NULL,
         CASE WHEN p_comments
               AND m.date_of_birth IS NOT NULL
               AND m.date_of_birth <= ((sv.created_at AT TIME ZONE 'UTC') - INTERVAL '18 years')::date
              THEN NULLIF(btrim(sv.comment), '') END,
         f30.v, f90.v
    FROM net_outcome_scope(p_org, p_course, p_offering, p_cohort, p_from, p_to) s
    LEFT JOIN members m ON m.id = s.member_id
    LEFT JOIN net_certificates cert ON cert.enrollment_id = s.enrollment_id
    LEFT JOIN net_surveys sv ON sv.enrollment_id = s.enrollment_id
    LEFT JOIN LATERAL (
      SELECT a.score::numeric * 100 / a.total AS pct, a.created_at, a.objective_scores
        FROM net_attempts a
       WHERE a.enrollment_id = s.enrollment_id AND a.kind = 'pretest' AND a.total > 0
       ORDER BY a.created_at, a.id LIMIT 1
    ) pre ON true
    LEFT JOIN LATERAL (
      SELECT a.score::numeric * 100 / a.total AS pct, a.created_at, a.objective_scores
        FROM net_attempts a
       WHERE a.enrollment_id = s.enrollment_id AND a.kind = 'posttest' AND a.total > 0
       ORDER BY a.created_at, a.id LIMIT 1
    ) post ON true
    LEFT JOIN LATERAL (
      SELECT count(*)::int AS attempts,
             COALESCE(bool_or(a.passed), false) AS passed,
             max(a.score::numeric * 100 / NULLIF(a.total, 0)) AS best
        FROM net_attempts a
       WHERE a.enrollment_id = s.enrollment_id AND a.kind = 'final'
    ) fin ON true
    LEFT JOIN LATERAL (
      SELECT a.objective_scores
        FROM net_attempts a
       WHERE a.enrollment_id = s.enrollment_id AND a.kind = 'final'
       ORDER BY a.created_at DESC, a.id DESC LIMIT 1
    ) fin_last ON true
    LEFT JOIN LATERAL (
      SELECT COALESCE(sum(COALESCE(at.minutes, ev.contact_minutes, 0)), 0)::int AS minutes,
             count(*)::int AS sessions
        FROM net_attendance at
        JOIN net_events ev ON ev.id = at.event_id
       WHERE at.enrollment_id = s.enrollment_id
         AND at.status IN ('present', 'late')
         AND (p_from IS NULL OR net_utc_day(ev.starts_at) >= p_from)
         AND (p_to IS NULL OR net_utc_day(ev.starts_at) <= p_to)
    ) att ON true
    LEFT JOIN LATERAL (
      SELECT COALESCE(sum(LEAST(GREATEST(c.seconds, 0), 1800)) FILTER (
               WHERE c.completed_at IS NOT NULL
                 AND (p_from IS NULL OR net_utc_day(c.completed_at) >= p_from)
                 AND (p_to IS NULL OR net_utc_day(c.completed_at) <= p_to)
             ), 0)::bigint AS secs,
             count(*) FILTER (WHERE c.completed_at IS NULL)::int AS undated
        FROM net_item_completions c
       WHERE c.enrollment_id = s.enrollment_id
    ) tot ON true
    LEFT JOIN LATERAL (
      SELECT COALESCE(sum(LEAST(GREATEST(a.seconds, 0), 3600)), 0)::bigint AS secs
        FROM net_attempts a
       WHERE a.enrollment_id = s.enrollment_id
         AND a.seconds IS NOT NULL
         AND (p_from IS NULL OR net_utc_day(a.created_at) >= p_from)
         AND (p_to IS NULL OR net_utc_day(a.created_at) <= p_to)
    ) ats ON true
    LEFT JOIN LATERAL (
      SELECT jsonb_build_object('in_training', f.in_training, 'credential', NULLIF(btrim(f.credential), ''),
                                'employed_it', f.employed_it, 'in_school', f.in_school, 'recorded_at', f.recorded_at) AS v
        FROM net_followups f WHERE f.enrollment_id = s.enrollment_id AND f.checkpoint = 30
    ) f30 ON true
    LEFT JOIN LATERAL (
      SELECT jsonb_build_object('in_training', f.in_training, 'credential', NULLIF(btrim(f.credential), ''),
                                'employed_it', f.employed_it, 'in_school', f.in_school, 'recorded_at', f.recorded_at) AS v
        FROM net_followups f WHERE f.enrollment_id = s.enrollment_id AND f.checkpoint = 90
    ) f90 ON true
$$;

-- Everything on the outcomes page, as one JSON object. Survey comments are
-- never in here (see net_outcome_comments). Demographic counts come back
-- already suppressed (NULL = fewer than 5) and only for adults in orgs that
-- collect them.
CREATE FUNCTION net_outcomes(
  p_org UUID, p_course UUID, p_offering UUID, p_cohort UUID, p_from DATE, p_to DATE
) RETURNS JSONB
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  WITH l AS MATERIALIZED (
    SELECT * FROM net_outcome_learners(p_org, p_course, p_offering, p_cohort, p_from, p_to, false)
  ),
  paired AS (
    SELECT * FROM l WHERE pre_pct IS NOT NULL AND post_pct IS NOT NULL
  ),
  -- Per objective, per course: pre and post only from learners who answered
  -- that objective on both tests; final from each taker's latest attempt.
  obj_rows AS (
    SELECT l.course_id, k.key,
           CASE WHEN l.pre_pct IS NOT NULL AND l.post_pct IS NOT NULL THEN net_objective_pct(l.pre_objectives -> k.key) END AS pre_p,
           CASE WHEN l.pre_pct IS NOT NULL AND l.post_pct IS NOT NULL THEN net_objective_pct(l.post_objectives -> k.key) END AS post_p,
           net_objective_pct(l.final_objectives -> k.key) AS fin_p
      FROM l
      CROSS JOIN LATERAL (
        SELECT DISTINCT x.key FROM (
          SELECT jsonb_object_keys(CASE WHEN jsonb_typeof(l.pre_objectives) = 'object' THEN l.pre_objectives ELSE '{}'::jsonb END)
          UNION ALL
          SELECT jsonb_object_keys(CASE WHEN jsonb_typeof(l.post_objectives) = 'object' THEN l.post_objectives ELSE '{}'::jsonb END)
          UNION ALL
          SELECT jsonb_object_keys(CASE WHEN jsonb_typeof(l.final_objectives) = 'object' THEN l.final_objectives ELSE '{}'::jsonb END)
        ) AS x(key)
      ) k
  ),
  obj AS (
    SELECT course_id, key,
           count(*) FILTER (WHERE pre_p IS NOT NULL AND post_p IS NOT NULL) AS paired,
           avg(pre_p) FILTER (WHERE pre_p IS NOT NULL AND post_p IS NOT NULL) AS pre,
           avg(post_p) FILTER (WHERE pre_p IS NOT NULL AND post_p IS NOT NULL) AS post,
           count(fin_p) AS final_takers,
           avg(fin_p) AS final
      FROM obj_rows
     GROUP BY course_id, key
  ),
  obj_text AS (
    SELECT DISTINCT ON (m.course_id, o ->> 'key')
           m.course_id, o ->> 'key' AS key, o ->> 'text' AS text, m.title AS chapter, m.position, ord.n
      FROM net_course_modules m
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(m.objectives) = 'array' THEN m.objectives ELSE '[]'::jsonb END
      ) WITH ORDINALITY AS ord(o, n)
     WHERE m.course_id IN (SELECT DISTINCT course_id FROM l)
     ORDER BY m.course_id, o ->> 'key', m.position
  ),
  survey AS (
    SELECT kv.key, count(*) AS responses, avg((kv.value #>> '{}')::numeric) AS average
      FROM net_surveys sv
      JOIN l ON l.enrollment_id = sv.enrollment_id
      CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(sv.ratings) = 'object' THEN sv.ratings ELSE '{}'::jsonb END) kv
     WHERE jsonb_typeof(kv.value) = 'number'
     GROUP BY kv.key
  ),
  people AS (
    SELECT DISTINCT ON (member_id) member_id, age_years
      FROM l ORDER BY member_id, enrolled_at
  ),
  bands AS (
    SELECT b.band, b.ord, count(p.member_id) AS n
      FROM (VALUES ('13-15', 1, 13, 15), ('16-17', 2, 16, 17), ('18-24', 3, 18, 24),
                   ('25-44', 4, 25, 44), ('45+', 5, 45, 200)) AS b(band, ord, lo, hi)
      LEFT JOIN people p ON p.age_years BETWEEN b.lo AND b.hi
     GROUP BY b.band, b.ord
    UNION ALL
    SELECT 'unknown', 6, count(*) FROM people WHERE age_years IS NULL OR age_years < 13
  ),
  -- Adults (18+ today) in orgs that collect demographics, who chose to answer.
  demo AS (
    SELECT d.*
      FROM net_member_demographics d
     WHERE d.member_id IN (
       SELECT l.member_id FROM l JOIN net_orgs og ON og.id = l.org_id
        WHERE og.collect_demographics AND l.is_adult
     )
  ),
  answers AS (
    SELECT 'gender' AS q, gender AS a FROM demo WHERE NULLIF(gender, '') IS NOT NULL
    UNION ALL SELECT 'veteran', veteran FROM demo WHERE NULLIF(veteran, '') IS NOT NULL
    UNION ALL SELECT 'employment', employment_status FROM demo WHERE NULLIF(employment_status, '') IS NOT NULL
    UNION ALL SELECT 'education', education_level FROM demo WHERE NULLIF(education_level, '') IS NOT NULL
    UNION ALL
    SELECT 'race', r.v FROM demo
      CROSS JOIN LATERAL jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(race_ethnicity) = 'array' THEN race_ethnicity ELSE '[]'::jsonb END) AS r(v)
    UNION ALL
    SELECT 'covered', c.v FROM demo
      CROSS JOIN LATERAL jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(covered_populations) = 'array' THEN covered_populations ELSE '[]'::jsonb END) AS c(v)
  ),
  answer_counts AS (
    SELECT q, a, count(*) AS n FROM answers GROUP BY q, a
  ),
  -- Zip codes: only codes with 5 or more people are named; the rest are one
  -- "other" line, itself suppressed when under 5.
  zips AS (
    SELECT zip AS a, count(*) AS n FROM demo WHERE zip ~ '^[0-9]{5}$' GROUP BY zip
  ),
  zip_items AS (
    SELECT a, n FROM zips WHERE n >= 5
    UNION ALL
    SELECT 'other', sum(n)::bigint FROM zips WHERE n < 5 HAVING sum(n) > 0
  )
  SELECT jsonb_build_object(
    'learners', (
      SELECT jsonb_build_object(
        'inReport', count(*),
        'people', count(DISTINCT member_id),
        'enrolled', count(*) FILTER (WHERE enrolled_in_range),
        'active30', count(*) FILTER (WHERE active30),
        'completed', count(*) FILTER (WHERE completed_in_range),
        'certificates', count(*) FILTER (WHERE certificate_in_range),
        'completedNoDate', count(*) FILTER (WHERE status = 'completed' AND completed_at IS NULL),
        'undatedSteps', COALESCE(sum(undated_steps), 0),
        'attendedMinutes', COALESCE(sum(attended_minutes), 0),
        'learnersAttended', count(*) FILTER (WHERE sessions_attended > 0),
        'taskSeconds', COALESCE(sum(task_seconds), 0),
        'finalTakers', count(*) FILTER (WHERE final_attempts > 0),
        'finalPassed', count(*) FILTER (WHERE final_attempts > 0 AND final_passed),
        'finalAvgAttempts', avg(final_attempts) FILTER (WHERE final_attempts > 0),
        'surveyResponses', count(*) FILTER (WHERE survey_answered),
        'due30', count(*) FILTER (WHERE status = 'completed' AND completed_at <= NOW() - INTERVAL '30 days'),
        'due90', count(*) FILTER (WHERE status = 'completed' AND completed_at <= NOW() - INTERVAL '90 days')
      ) FROM l
    ),
    'sessionsHeld', (
      SELECT count(DISTINCT at.event_id)
        FROM net_attendance at
        JOIN l ON l.enrollment_id = at.enrollment_id
        JOIN net_events ev ON ev.id = at.event_id
       WHERE at.status IN ('present', 'late')
         AND (p_from IS NULL OR net_utc_day(ev.starts_at) >= p_from)
         AND (p_to IS NULL OR net_utc_day(ev.starts_at) <= p_to)
    ),
    'tests', (
      SELECT jsonb_build_object(
        'paired', count(*),
        'avgPre', avg(pre_pct),
        'avgPost', avg(post_pct),
        'avgGain', avg(post_pct - pre_pct),
        'gained', count(*) FILTER (WHERE post_pct > pre_pct)
      ) FROM paired
    ),
    'objectives', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'courseId', obj.course_id, 'key', obj.key, 'text', t.text, 'chapter', t.chapter,
               'paired', obj.paired, 'pre', obj.pre, 'post', obj.post, 'gain', obj.post - obj.pre,
               'finalTakers', obj.final_takers, 'final', obj.final
             ) ORDER BY obj.course_id, t.position NULLS LAST, t.n NULLS LAST, obj.key), '[]'::jsonb)
        FROM obj
        LEFT JOIN obj_text t ON t.course_id = obj.course_id AND t.key = obj.key
    ),
    'survey', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('key', key, 'responses', responses, 'average', average)
             ORDER BY key), '[]'::jsonb)
        FROM survey
    ),
    'followups', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'checkpoint', g.checkpoint, 'recorded', g.recorded, 'inTraining', g.in_training,
               'credential', g.credential, 'employedIt', g.employed_it, 'inSchool', g.in_school
             ) ORDER BY g.checkpoint), '[]'::jsonb)
        FROM (
          SELECT f.checkpoint,
                 count(*) AS recorded,
                 count(*) FILTER (WHERE f.in_training) AS in_training,
                 count(*) FILTER (WHERE NULLIF(btrim(f.credential), '') IS NOT NULL) AS credential,
                 count(*) FILTER (WHERE f.employed_it) AS employed_it,
                 count(*) FILTER (WHERE f.in_school) AS in_school
            FROM net_followups f
            JOIN l ON l.enrollment_id = f.enrollment_id
           GROUP BY f.checkpoint
        ) g
    ),
    'ageBands', (
      SELECT jsonb_agg(jsonb_build_object('band', band, 'count', net_suppress(n)) ORDER BY ord) FROM bands
    ),
    'demographics', jsonb_build_object(
      'collecting', EXISTS (SELECT 1 FROM l JOIN net_orgs og ON og.id = l.org_id WHERE og.collect_demographics),
      'respondents', (SELECT net_suppress(count(*)) FROM demo),
      'answers', (
        SELECT COALESCE(jsonb_object_agg(q, items), '{}'::jsonb) FROM (
          SELECT q, jsonb_agg(jsonb_build_object('answer', a, 'count', net_suppress(n)) ORDER BY n DESC, a) AS items
            FROM answer_counts GROUP BY q
          UNION ALL
          SELECT 'zip', jsonb_agg(jsonb_build_object('answer', a, 'count', net_suppress(n))
                                  ORDER BY (a = 'other'), n DESC, a)
            FROM zip_items HAVING count(*) > 0
        ) z
      )
    )
  )
$$;

-- Totals by organization, by offering and by course, for the staff page:
-- the same per-learner rows, grouped.
CREATE FUNCTION net_outcomes_breakdown(
  p_org UUID, p_course UUID, p_offering UUID, p_cohort UUID, p_from DATE, p_to DATE
) RETURNS TABLE (
  grp TEXT, org_id UUID, offering_id UUID, course_id UUID,
  in_report BIGINT, enrolled BIGINT, active30 BIGINT, completed BIGINT, certificates BIGINT,
  paired BIGINT, avg_pre NUMERIC, avg_post NUMERIC, avg_gain NUMERIC
)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT CASE
           WHEN GROUPING(l.org_id) = 0 AND GROUPING(l.offering_id) = 0 THEN 'offering'
           WHEN GROUPING(l.org_id) = 0 THEN 'org'
           WHEN GROUPING(l.course_id) = 0 THEN 'course'
           ELSE 'total'
         END,
         l.org_id, l.offering_id, l.course_id,
         count(*),
         count(*) FILTER (WHERE l.enrolled_in_range),
         count(*) FILTER (WHERE l.active30),
         count(*) FILTER (WHERE l.completed_in_range),
         count(*) FILTER (WHERE l.certificate_in_range),
         count(*) FILTER (WHERE l.pre_pct IS NOT NULL AND l.post_pct IS NOT NULL),
         avg(l.pre_pct) FILTER (WHERE l.pre_pct IS NOT NULL AND l.post_pct IS NOT NULL),
         avg(l.post_pct) FILTER (WHERE l.pre_pct IS NOT NULL AND l.post_pct IS NOT NULL),
         avg(l.post_pct - l.pre_pct) FILTER (WHERE l.pre_pct IS NOT NULL AND l.post_pct IS NOT NULL)
    FROM net_outcome_learners(p_org, p_course, p_offering, p_cohort, p_from, p_to, false) l
   GROUP BY GROUPING SETS ((l.org_id, l.offering_id), (l.org_id), (l.course_id), ())
$$;

-- Survey comments for one organization's own outcomes page: only from
-- learners who were 18 or older when they answered. p_org is required; there
-- is no combined, all-organizations version on purpose.
CREATE FUNCTION net_outcome_comments(
  p_org UUID, p_course UUID, p_offering UUID, p_cohort UUID, p_from DATE, p_to DATE,
  p_limit INTEGER DEFAULT 200
) RETURNS TABLE (course_id UUID, comment TEXT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT l.course_id, l.survey_comment, sv.created_at
    FROM net_outcome_learners(p_org, p_course, p_offering, p_cohort, p_from, p_to, true) l
    JOIN net_surveys sv ON sv.enrollment_id = l.enrollment_id
   WHERE p_org IS NOT NULL
     AND l.org_id = p_org
     AND l.survey_comment IS NOT NULL
   ORDER BY sv.created_at DESC
   LIMIT GREATEST(LEAST(COALESCE(p_limit, 200), 1000), 0)
$$;

-- "Was this step clear?" per course and step. The course comes from the
-- enrollment, so answers on a removed step still count.
CREATE FUNCTION net_step_feedback_report(p_course UUID)
RETURNS TABLE (course_id UUID, item_id UUID, answers BIGINT, clear BIGINT)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT o.course_id, f.item_id, count(*), count(*) FILTER (WHERE f.clear)
    FROM net_step_feedback f
    JOIN net_enrollments e ON e.id = f.enrollment_id
    JOIN net_offerings o ON o.id = e.offering_id
   WHERE p_course IS NULL OR o.course_id = p_course
   GROUP BY o.course_id, f.item_id
$$;

-- Step feedback comments, only from learners who were 18 or older when they
-- wrote them. Newest first.
CREATE FUNCTION net_step_feedback_comments(p_course UUID, p_limit INTEGER DEFAULT 500)
RETURNS TABLE (course_id UUID, item_id UUID, clear BOOLEAN, comment TEXT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
  SELECT o.course_id, f.item_id, f.clear, btrim(f.comment), f.created_at
    FROM net_step_feedback f
    JOIN net_enrollments e ON e.id = f.enrollment_id
    JOIN net_offerings o ON o.id = e.offering_id
    JOIN members m ON m.id = e.member_id
   WHERE (p_course IS NULL OR o.course_id = p_course)
     AND NULLIF(btrim(f.comment), '') IS NOT NULL
     AND m.date_of_birth IS NOT NULL
     AND m.date_of_birth <= ((f.created_at AT TIME ZONE 'UTC') - INTERVAL '18 years')::date
   ORDER BY f.created_at DESC
   LIMIT GREATEST(LEAST(COALESCE(p_limit, 500), 2000), 0)
$$;

-- Service role only.
DO $$
DECLARE fn TEXT;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'net_utc_day(TIMESTAMPTZ)',
    'net_suppress(BIGINT)',
    'net_objective_pct(JSONB)',
    'net_outcome_scope(UUID, UUID, UUID, UUID, DATE, DATE)',
    'net_outcome_learners(UUID, UUID, UUID, UUID, DATE, DATE, BOOLEAN)',
    'net_outcomes(UUID, UUID, UUID, UUID, DATE, DATE)',
    'net_outcomes_breakdown(UUID, UUID, UUID, UUID, DATE, DATE)',
    'net_outcome_comments(UUID, UUID, UUID, UUID, DATE, DATE, INTEGER)',
    'net_step_feedback_report(UUID)',
    'net_step_feedback_comments(UUID, INTEGER)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated;', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role;', fn);
  END LOOP;
END $$;
