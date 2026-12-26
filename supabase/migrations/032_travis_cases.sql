-- ============================================================================
-- 032: Travis for case managers, and the Path Forward intake
--   - case_appointments: calls, video calls and visits booked for a case
--   - travis_actions: what Travis drafted (an email, a call, a note). Nothing
--     here happens until a staff member approves it, and the row keeps who did
--   - travis_staff_messages: each staff member's own chat with Travis
--   - travis_member_messages: an adult member's own chat with Travis
--   - path_forward_intakes: the intake form, filled in by hand or with Travis
-- Additive and re-runnable. Apply AFTER 031, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS case_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'call' CHECK (kind IN ('call', 'video', 'in_person')),
  starts_at TIMESTAMPTZ NOT NULL,
  minutes INTEGER NOT NULL DEFAULT 30 CHECK (minutes BETWEEN 5 AND 480),
  -- A phone number, a video link or an address. Goes in the confirmation email.
  location TEXT,
  -- Goes in the confirmation email, so it is written to the participant.
  message TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'done', 'missed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_case_appointments_participant ON case_appointments(participant_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_case_appointments_staff ON case_appointments(staff_id, starts_at) WHERE status = 'scheduled';

CREATE TABLE IF NOT EXISTS travis_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('email', 'appointment', 'checkin')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'working', 'done', 'dismissed')),
  result TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_travis_actions_open ON travis_actions(staff_id, created_at DESC) WHERE status = 'proposed';

CREATE TABLE IF NOT EXISTS travis_staff_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Null for a chat about the whole caseload.
  participant_id UUID REFERENCES participants(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_travis_staff_messages ON travis_staff_messages(staff_id, participant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS travis_member_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_travis_member_messages ON travis_member_messages(member_id, created_at DESC);

CREATE TABLE IF NOT EXISTS path_forward_intakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL UNIQUE REFERENCES members(id) ON DELETE CASCADE,
  participant_id UUID REFERENCES participants(id) ON DELETE SET NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row level security with no policies: only the server's service role reads or
-- writes these, after the app has checked whose case (or whose chat) it is.
-- One staff member's chat is not visible to another through the API.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'case_appointments', 'travis_actions', 'travis_staff_messages',
    'travis_member_messages', 'path_forward_intakes'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['case_appointments', 'path_forward_intakes'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s '
      'FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  END LOOP;
END $$;
