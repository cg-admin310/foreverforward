-- ============================================================================
-- 038: Lula tutoring, hours and the educator fund
--   - lula_tutoring: which kid works with which tutor. A parent or guardian
--     says yes to every pairing
--   - lula_tutor_invites: a tutor's invitation to a family, by email
--   - lula_sessions, lula_session_kids: planned and finished sessions, the
--     minutes that count, who came and how it went
--   - lula_fund, lula_fund_moves, lula_pay: the hourly rate, money put in the
--     fund, and what each tutor earned each month. The tutor takes the pay or
--     gives it back. The app never moves money: staff record what they paid
--   - lula_course_checks: a course an educator sent to Forever Forward before
--     kids can open it
--   - lula_style_tries: AI versions of a lesson that were tried
-- Additive and re-runnable. Apply AFTER 037, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- Set by staff, never by the tutor: their own rate (empty means the fund's),
-- and the only places a session can happen.
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS hourly_cents INTEGER CHECK (hourly_cents BETWEEN 0 AND 50000);
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS meet_link TEXT NOT NULL DEFAULT '';
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS meet_place TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS lula_tutoring (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES lula_tutors(member_id) ON DELETE CASCADE,
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  -- asked: a parent asked, the tutor decides. invited: the parent decides.
  status TEXT NOT NULL CHECK (status IN ('asked', 'invited', 'active', 'ended', 'declined')),
  bucket TEXT NOT NULL DEFAULT 'math' CHECK (bucket IN ('math', 'words', 'science', 'talk', 'mind')),
  -- What the parent wrote, and the goal the tutor set.
  note TEXT NOT NULL DEFAULT '',
  goal TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tutor_id, kid_id)
);
CREATE INDEX IF NOT EXISTS idx_lula_tutoring_kid ON lula_tutoring(kid_id);

CREATE TABLE IF NOT EXISTS lula_tutor_invites (
  tutor_id UUID NOT NULL REFERENCES lula_tutors(member_id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tutor_id, email)
);

CREATE TABLE IF NOT EXISTS lula_pay (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number BIGINT GENERATED ALWAYS AS IDENTITY,
  -- Kept with the name if the account is ever deleted: these are money records.
  tutor_id UUID REFERENCES members(id) ON DELETE SET NULL,
  tutor_name TEXT NOT NULL,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  minutes INTEGER NOT NULL CHECK (minutes > 0),
  cents INTEGER NOT NULL CHECK (cents >= 0),
  choice TEXT CHECK (choice IN ('pay', 'give')),
  chose_at TIMESTAMPTZ,
  emailed_at TIMESTAMPTZ,
  -- When staff paid it, or recorded the gift.
  settled_at TIMESTAMPTZ,
  settled_by UUID REFERENCES users(id) ON DELETE SET NULL,
  how TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tutor_id, month),
  CHECK (settled_at IS NULL OR choice IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS lula_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES lula_tutors(member_id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  planned_minutes INTEGER NOT NULL DEFAULT 45 CHECK (planned_minutes BETWEEN 10 AND 240),
  place TEXT NOT NULL CHECK (place IN ('video', 'in_person')),
  bucket TEXT NOT NULL CHECK (bucket IN ('math', 'words', 'science', 'talk', 'mind')),
  plan TEXT NOT NULL DEFAULT '',
  ai_plans SMALLINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'live', 'done', 'missed', 'canceled')),
  began_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  -- What counts toward pay. A group session counts once.
  minutes INTEGER NOT NULL DEFAULT 0 CHECK (minutes BETWEEN 0 AND 720),
  rate_cents INTEGER,
  -- waiting: a person at Forever Forward looks before it counts.
  counted TEXT NOT NULL DEFAULT 'ok' CHECK (counted IN ('ok', 'waiting', 'no')),
  why TEXT NOT NULL DEFAULT '',
  checked_by UUID REFERENCES users(id) ON DELETE SET NULL,
  pay_id UUID REFERENCES lula_pay(id) ON DELETE SET NULL,
  reminded_at TIMESTAMPTZ,
  nudged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status <> 'done' OR (began_at IS NOT NULL AND ended_at > began_at))
);
CREATE INDEX IF NOT EXISTS idx_lula_sessions_tutor ON lula_sessions(tutor_id, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_lula_sessions_soon ON lula_sessions(starts_at) WHERE status = 'planned';
-- One clock running at a time, and the same minutes can't be logged twice.
CREATE UNIQUE INDEX IF NOT EXISTS idx_lula_sessions_live ON lula_sessions(tutor_id) WHERE status = 'live';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lula_sessions_no_overlap') THEN
    ALTER TABLE lula_sessions ADD CONSTRAINT lula_sessions_no_overlap
      EXCLUDE USING gist (tutor_id WITH =, tstzrange(began_at, ended_at) WITH &&) WHERE (status = 'done' AND counted <> 'no');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS lula_session_kids (
  session_id UUID NOT NULL REFERENCES lula_sessions(id) ON DELETE CASCADE,
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  came BOOLEAN,
  -- 1 needs more time, 2 getting there, 3 got it.
  went SMALLINT CHECK (went BETWEEN 1 AND 3),
  -- What they worked on. Their parent reads this.
  did TEXT NOT NULL DEFAULT '',
  -- A set phrase the kid tapped. Kids can't type to a tutor.
  thanks SMALLINT CHECK (thanks BETWEEN 0 AND 3),
  PRIMARY KEY (session_id, kid_id)
);
CREATE INDEX IF NOT EXISTS idx_lula_session_kids ON lula_session_kids(kid_id);

CREATE TABLE IF NOT EXISTS lula_fund (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  -- Empty until Forever Forward sets it. Hours still count; months wait to close.
  hourly_cents INTEGER CHECK (hourly_cents BETWEEN 0 AND 50000),
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO lula_fund (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS lula_fund_moves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Money in is above zero. A correction can be below.
  cents INTEGER NOT NULL CHECK (cents <> 0),
  note TEXT NOT NULL,
  on_date DATE NOT NULL,
  made_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_course_checks (
  course_id UUID PRIMARY KEY REFERENCES net_courses(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'open', 'changes')),
  note TEXT NOT NULL DEFAULT '',
  checked_by UUID REFERENCES users(id) ON DELETE SET NULL,
  asked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Which other versions of a lesson AI has tried to write, so one that keeps
-- failing isn't paid for again and again.
CREATE TABLE IF NOT EXISTS lula_style_tries (
  lesson_id UUID NOT NULL REFERENCES net_lessons(id) ON DELETE CASCADE,
  style TEXT NOT NULL,
  tries SMALLINT NOT NULL DEFAULT 1,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (lesson_id, style)
);

-- Server only: the app checks who is asking before it reads or writes these.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_tutoring', 'lula_tutor_invites', 'lula_pay', 'lula_sessions', 'lula_session_kids', 'lula_fund', 'lula_fund_moves', 'lula_course_checks', 'lula_style_tries'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['lula_tutoring', 'lula_sessions'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format('CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  END LOOP;
END $$;

-- Adds up a finished month (Los Angeles time), once per tutor. Safe to run
-- again. A session approved after its month closed goes into the next one.
CREATE OR REPLACE FUNCTION lula_close_month(p_month DATE)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_end TIMESTAMPTZ := (p_month + INTERVAL '1 month') AT TIME ZONE 'America/Los_Angeles';
  r RECORD;
  v_id UUID;
  n INTEGER := 0;
BEGIN
  IF EXTRACT(DAY FROM p_month) <> 1 OR v_end > NOW() THEN RAISE EXCEPTION 'That month is not over'; END IF;
  PERFORM pg_advisory_xact_lock(38038);
  FOR r IN
    SELECT s.tutor_id, t.display_name, SUM(s.minutes)::INTEGER AS minutes,
      ROUND(SUM(s.minutes * COALESCE(s.rate_cents, t.hourly_cents, f.hourly_cents)) / 60.0)::INTEGER AS cents,
      ARRAY_AGG(s.id) AS ids
    FROM lula_sessions s
    JOIN lula_tutors t ON t.member_id = s.tutor_id
    CROSS JOIN lula_fund f
    WHERE s.status = 'done' AND s.counted = 'ok' AND s.pay_id IS NULL AND s.minutes > 0
      AND s.began_at < v_end AND COALESCE(s.rate_cents, t.hourly_cents, f.hourly_cents) IS NOT NULL
    GROUP BY s.tutor_id, t.display_name
    -- Somebody whose rate is zero is a volunteer: hours, but no pay to choose about.
    HAVING SUM(s.minutes * COALESCE(s.rate_cents, t.hourly_cents, f.hourly_cents)) >= 30
  LOOP
    v_id := NULL;
    INSERT INTO lula_pay (tutor_id, tutor_name, month, minutes, cents)
    SELECT r.tutor_id, COALESCE(NULLIF(TRIM(m.full_name), ''), r.display_name), p_month, r.minutes, r.cents FROM members m WHERE m.id = r.tutor_id
    ON CONFLICT (tutor_id, month) DO NOTHING RETURNING id INTO v_id;
    IF v_id IS NOT NULL THEN
      UPDATE lula_sessions SET pay_id = v_id WHERE id = ANY(r.ids);
      n := n + 1;
    END IF;
  END LOOP;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION lula_close_month(DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION lula_close_month(DATE) TO service_role;
