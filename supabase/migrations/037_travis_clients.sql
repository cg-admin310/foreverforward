-- ============================================================================
-- 037: Client pages, booking, reminders and next steps
--   - client_links: a private page for one adult client, opened from an email.
--     The address is signed by the server, so the table never holds the secret
--   - staff_booking, staff_hours, staff_time_off: when a case manager can be booked
--   - case_appointments: an end time, and no two bookings at once for one person
--   - case_steps: a client's next steps, seen by them and their case manager
--   - client_reminders: a reminder a case manager set for a day and time
--   - intakes and member chats can belong to a case without an account
-- Additive and re-runnable. Apply AFTER 032, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

ALTER TABLE participants ADD COLUMN IF NOT EXISTS reminders_on BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE participants ADD COLUMN IF NOT EXISTS intake_requested_at TIMESTAMPTZ;
ALTER TABLE participants ADD COLUMN IF NOT EXISTS intake_nudges INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS client_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  -- They said they are 18 or older. Nothing on the page shows before that.
  adult_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_client_links_participant ON client_links(participant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS staff_booking (
  staff_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  is_on BOOLEAN NOT NULL DEFAULT FALSE,
  -- People with no case manager yet can book this person, who then takes the case.
  takes_new BOOLEAN NOT NULL DEFAULT FALSE,
  minutes INTEGER NOT NULL DEFAULT 30 CHECK (minutes IN (15, 20, 30, 45, 60)),
  notice_hours INTEGER NOT NULL DEFAULT 12 CHECK (notice_hours BETWEEN 1 AND 168),
  days_ahead INTEGER NOT NULL DEFAULT 14 CHECK (days_ahead BETWEEN 1 AND 60),
  -- Blank means that way of meeting isn't offered. Calls are always offered.
  video_link TEXT,
  address TEXT,
  morning_note BOOLEAN NOT NULL DEFAULT TRUE,
  morning_sent_on DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Los Angeles time. weekday: 0 is Sunday.
CREATE TABLE IF NOT EXISTS staff_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  opens TIME NOT NULL,
  closes TIME NOT NULL,
  CHECK (closes > opens)
);
CREATE INDEX IF NOT EXISTS idx_staff_hours ON staff_hours(staff_id, weekday);

CREATE TABLE IF NOT EXISTS staff_time_off (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  CHECK (ends_on >= starts_on)
);
CREATE INDEX IF NOT EXISTS idx_staff_time_off ON staff_time_off(staff_id, ends_on);

ALTER TABLE case_appointments ADD COLUMN IF NOT EXISTS ends_at TIMESTAMPTZ;
ALTER TABLE case_appointments ADD COLUMN IF NOT EXISTS booked_by TEXT NOT NULL DEFAULT 'staff';
ALTER TABLE case_appointments ADD COLUMN IF NOT EXISTS reminded_day_at TIMESTAMPTZ;
ALTER TABLE case_appointments ADD COLUMN IF NOT EXISTS reminded_soon_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION set_case_appointment_end() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.ends_at := NEW.starts_at + make_interval(mins => NEW.minutes);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS case_appointment_end ON case_appointments;
CREATE TRIGGER case_appointment_end BEFORE INSERT OR UPDATE ON case_appointments
  FOR EACH ROW EXECUTE FUNCTION set_case_appointment_end();
UPDATE case_appointments SET minutes = minutes WHERE ends_at IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'case_appointments_no_overlap') THEN
    ALTER TABLE case_appointments ADD CONSTRAINT case_appointments_no_overlap
      EXCLUDE USING gist (staff_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
      WHERE (status = 'scheduled');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS case_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  -- The client reads this, so it is written to them.
  text TEXT NOT NULL CHECK (char_length(text) BETWEEN 2 AND 200),
  due_on DATE,
  done_at TIMESTAMPTZ,
  done_by TEXT CHECK (done_by IN ('client', 'staff')),
  reminded_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_case_steps ON case_steps(participant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_case_steps_due ON case_steps(due_on) WHERE done_at IS NULL;

CREATE TABLE IF NOT EXISTS client_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
  send_at TIMESTAMPTZ NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'sending', 'sent', 'cancelled', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_client_reminders_due ON client_reminders(send_at) WHERE status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_client_reminders_participant ON client_reminders(participant_id, send_at);

ALTER TABLE path_forward_intakes ALTER COLUMN member_id DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_intakes_participant ON path_forward_intakes(participant_id) WHERE participant_id IS NOT NULL;
ALTER TABLE travis_member_messages ALTER COLUMN member_id DROP NOT NULL;
ALTER TABLE travis_member_messages ADD COLUMN IF NOT EXISTS participant_id UUID REFERENCES participants(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_travis_client_messages ON travis_member_messages(participant_id, created_at DESC);

ALTER TABLE travis_actions DROP CONSTRAINT IF EXISTS travis_actions_kind_check;
ALTER TABLE travis_actions ADD CONSTRAINT travis_actions_kind_check
  CHECK (kind IN ('email', 'appointment', 'checkin', 'link', 'reminder', 'steps'));

-- Row level security with no policies: only the server's service role reads or
-- writes these, after the app has checked whose case it is.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['client_links', 'staff_booking', 'staff_hours', 'staff_time_off', 'case_steps', 'client_reminders'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;
