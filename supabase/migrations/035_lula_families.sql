-- ============================================================================
-- 035: Lula families
--   - lula_parents: a parent or guardian's account. They confirm their email,
--     and Forever Forward talks with them once before their kid can meet
--     anyone (checked_at)
--   - lula_kids: which kid belongs to which parent, the kid's grade and sign-in
--     name, and what the parent has switched on
--   - three schools: elementary, middle and high. Each is its own class site, so
--     classmates, courses, educators and rooms stay with their own ages
--   - lula_activity: what each kid did, for their parent to read
--   - lula_notes: what an educator writes home
--   - rooms and voice now ask the parent's switches, in the database too
--   - on Lula's class site only educators and staff post, so kids can't type
--     to each other
-- Additive and re-runnable. Apply AFTER 034, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS lula_parents (
  member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  phone TEXT NOT NULL DEFAULT '',
  -- When they said they're the adult in charge and agreed to the terms.
  agreed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- An email each week with what their kids did.
  weekly BOOLEAN NOT NULL DEFAULT true,
  -- The link we emailed, scrambled. The link itself is never kept.
  token_hash TEXT,
  token_sent_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  -- The address they confirmed. If they change it, they confirm the new one.
  verified_email TEXT NOT NULL DEFAULT '',
  -- Set by staff after talking with them.
  checked_at TIMESTAMPTZ,
  checked_by UUID REFERENCES users(id) ON DELETE SET NULL,
  check_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_kids (
  kid_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  parent_id UUID NOT NULL REFERENCES lula_parents(member_id) ON DELETE CASCADE,
  -- What they sign in with. Empty for a teen who signs in with their own email.
  username TEXT UNIQUE CHECK (username ~ '^[a-z0-9]{4,20}$'),
  -- 0 is kindergarten.
  grade SMALLINT NOT NULL CHECK (grade BETWEEN 0 AND 12),
  school TEXT NOT NULL GENERATED ALWAYS AS (CASE WHEN grade <= 5 THEN 'elementary' WHEN grade <= 8 THEN 'middle' ELSE 'high' END) STORED,
  games BOOLEAN NOT NULL DEFAULT false,
  friends BOOLEAN NOT NULL DEFAULT false,
  voice BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (kid_id <> parent_id),
  CHECK (friends OR NOT voice)
);
CREATE INDEX IF NOT EXISTS idx_lula_kids_parent ON lula_kids(parent_id);

CREATE TABLE IF NOT EXISTS lula_activity (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('play', 'learn', 'make', 'friends', 'educator')),
  line TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lula_activity ON lula_activity(kid_id, at DESC);

CREATE TABLE IF NOT EXISTS lula_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  from_id UUID REFERENCES members(id) ON DELETE SET NULL,
  from_name TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lula_notes ON lula_notes(kid_id, created_at DESC);

-- Server only: the app checks who is asking before it reads or writes these.
ALTER TABLE lula_parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE lula_kids ENABLE ROW LEVEL SECURITY;
ALTER TABLE lula_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE lula_notes ENABLE ROW LEVEL SECURITY;

-- One class site per school. "lula" is the middle school one.
INSERT INTO net_orgs (slug, name, tagline, serves_minors, join_mode, primary_color, accent_color)
VALUES
  ('lula-elementary', 'Lula Elementary', 'The elementary side of Lula', true, 'approval', '#1F5C45', '#F28B50'),
  ('lula-high', 'Lula High School', 'The high school side of Lula', true, 'approval', '#0F1E45', '#19C3A6')
ON CONFLICT (slug) DO NOTHING;
UPDATE net_orgs SET name = 'Lula Middle School', tagline = 'The middle school side of Lula' WHERE slug = 'lula' AND name = 'Lula';
UPDATE net_orgs SET who_can_post = 'leaders' WHERE slug IN ('lula', 'lula-elementary', 'lula-high');

-- A room belongs to one school.
ALTER TABLE lula_rooms ADD COLUMN IF NOT EXISTS school TEXT NOT NULL DEFAULT 'middle' CHECK (school IN ('middle', 'high'));
CREATE OR REPLACE FUNCTION lula_join_room(p_code TEXT, p_member UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_school TEXT;
BEGIN
  SELECT school INTO v_school FROM lula_rooms WHERE code = p_code AND expires_at > NOW() FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF NOT EXISTS (SELECT 1 FROM lula_kids WHERE kid_id = p_member AND school = v_school) THEN RETURN 'school'; END IF;
  IF EXISTS (SELECT 1 FROM lula_room_members WHERE code = p_code AND member_id = p_member) THEN RETURN 'ok'; END IF;
  IF (SELECT COUNT(*) FROM lula_room_members WHERE code = p_code) >= 8 THEN RETURN 'full'; END IF;
  INSERT INTO lula_room_members (code, member_id) VALUES (p_code, p_member);
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION lula_join_room(TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION lula_join_room(TEXT, UUID) TO service_role;

-- Realtime asks this before anyone hears or sends anything in a room: an
-- approved Lula member aged 13 to 17, whose parent or guardian has confirmed
-- their email, talked with Forever Forward, and switched friends on. The room
-- has to be their own school's.
CREATE OR REPLACE FUNCTION lula_in_room(p_topic TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_topic LIKE 'lula:%' AND EXISTS (
    SELECT 1
    FROM lula_room_members rm
    JOIN lula_rooms r ON r.code = rm.code AND r.expires_at > NOW()
    JOIN members m ON m.id = rm.member_id AND m.is_active
      AND m.date_of_birth <= (CURRENT_DATE - INTERVAL '13 years')
      AND m.date_of_birth > (CURRENT_DATE - INTERVAL '18 years')
    JOIN lula_kids k ON k.kid_id = m.id AND k.friends AND k.school = r.school
    JOIN net_orgs o ON o.slug = CASE k.school WHEN 'high' THEN 'lula-high' ELSE 'lula' END AND o.status = 'active'
    JOIN net_org_members om ON om.member_id = m.id AND om.org_id = o.id AND om.status = 'active'
    JOIN net_guardian_consents gc ON gc.member_id = m.id AND gc.org_id = o.id AND gc.status = 'confirmed'
    JOIN lula_parents p ON p.member_id = k.parent_id AND p.verified_at IS NOT NULL AND p.checked_at IS NOT NULL
    WHERE rm.member_id = auth.uid() AND rm.code = SUBSTRING(p_topic FROM 6)
  );
$$;
REVOKE ALL ON FUNCTION lula_in_room(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION lula_in_room(TEXT) TO authenticated;

-- Voice has its own channel, "lulavoice:<code>". Getting in takes everything a
-- room takes, plus the parent's switch for voice.
CREATE OR REPLACE FUNCTION lula_in_voice(p_topic TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_topic LIKE 'lulavoice:%'
    AND public.lula_in_room('lula:' || SUBSTRING(p_topic FROM 11))
    AND EXISTS (SELECT 1 FROM lula_kids k WHERE k.kid_id = auth.uid() AND k.voice);
$$;
REVOKE ALL ON FUNCTION lula_in_voice(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION lula_in_voice(TEXT) TO authenticated;
DROP POLICY IF EXISTS "lula voice: hear" ON realtime.messages;
CREATE POLICY "lula voice: hear" ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.messages.extension IN ('broadcast', 'presence') AND public.lula_in_voice((SELECT realtime.topic())));
DROP POLICY IF EXISTS "lula voice: send" ON realtime.messages;
CREATE POLICY "lula voice: send" ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (realtime.messages.extension IN ('broadcast', 'presence') AND public.lula_in_voice((SELECT realtime.topic())));
