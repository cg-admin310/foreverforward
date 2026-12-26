-- ============================================================================
-- 033: Lula, the youth side of Forever Forward
--   - net_orgs row "lula": educators build Lula courses with the same course
--     builder every partner organization uses, at /network/lula
--   - lula_progress: a signed-in member's points and looks (guests keep theirs
--     in their own browser)
--   - lula_tutors, lula_tutor_posts: tutor profiles and their feed. Nothing
--     shows until Forever Forward approves it
--   - lula_rooms: short-lived rooms friends join with a code. Only active,
--     guardian-approved Lula members aged 13 to 17 can open or join one
-- Additive and re-runnable. Apply AFTER 032, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

INSERT INTO net_orgs (slug, name, tagline, serves_minors, join_mode, primary_color, accent_color)
VALUES ('lula', 'Lula', 'The middle school side of Forever Forward', true, 'approval', '#0F1E45', '#FFC93C')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS lula_progress (
  member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  save JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_tutors (
  member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,48}$'),
  -- First name and last initial, or a classroom name.
  display_name TEXT NOT NULL,
  headline TEXT NOT NULL DEFAULT '',
  subjects TEXT[] NOT NULL DEFAULT '{}',
  how_i_teach TEXT NOT NULL DEFAULT '',
  interests TEXT[] NOT NULL DEFAULT '{}',
  ask_me TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#4C7DFF' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'paused')),
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_tutor_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES lula_tutors(member_id) ON DELETE CASCADE,
  bucket TEXT NOT NULL CHECK (bucket IN ('math', 'words', 'science', 'talk', 'mind')),
  kind TEXT NOT NULL DEFAULT 'tip' CHECK (kind IN ('tip', 'challenge', 'behind')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  -- For a challenge: tap to see it.
  answer TEXT,
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'approved', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lula_tutor_posts ON lula_tutor_posts(status, created_at DESC);

CREATE TABLE IF NOT EXISTS lula_rooms (
  code TEXT PRIMARY KEY CHECK (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_by UUID REFERENCES members(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '4 hours',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS lula_room_members (
  code TEXT NOT NULL REFERENCES lula_rooms(code) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (code, member_id)
);

-- Server only: the app checks who is asking before it reads or writes these.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_progress', 'lula_tutors', 'lula_tutor_posts', 'lula_rooms', 'lula_room_members'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['lula_progress', 'lula_tutors'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%1$s ON %1$s;', t);
    EXECUTE format('CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON %1$s FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', t);
  END LOOP;
END $$;

-- Opening or joining a room, in one step so a room can't go over eight players.
CREATE OR REPLACE FUNCTION lula_join_room(p_code TEXT, p_member UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM 1 FROM lula_rooms WHERE code = p_code AND expires_at > NOW() FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF EXISTS (SELECT 1 FROM lula_room_members WHERE code = p_code AND member_id = p_member) THEN RETURN 'ok'; END IF;
  IF (SELECT COUNT(*) FROM lula_room_members WHERE code = p_code) >= 8 THEN RETURN 'full'; END IF;
  INSERT INTO lula_room_members (code, member_id) VALUES (p_code, p_member);
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION lula_join_room(TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION lula_join_room(TEXT, UUID) TO service_role;

-- Realtime asks this before anyone hears or sends anything in a room. It
-- checks again that the player is still an approved Lula member aged 13 to 17,
-- with a parent or guardian's yes on file.
CREATE OR REPLACE FUNCTION lula_in_room(p_topic TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_topic LIKE 'lula:%' AND EXISTS (
    SELECT 1
    FROM lula_room_members rm
    JOIN lula_rooms r ON r.code = rm.code AND r.expires_at > NOW()
    JOIN members m ON m.id = rm.member_id AND m.is_active
      AND m.date_of_birth <= (CURRENT_DATE - INTERVAL '13 years')
      AND m.date_of_birth > (CURRENT_DATE - INTERVAL '18 years')
    JOIN net_org_members om ON om.member_id = m.id AND om.status = 'active'
    JOIN net_orgs o ON o.id = om.org_id AND o.slug = 'lula' AND o.status = 'active'
    JOIN net_guardian_consents gc ON gc.member_id = m.id AND gc.org_id = o.id AND gc.status = 'confirmed'
    WHERE rm.member_id = auth.uid() AND rm.code = SUBSTRING(p_topic FROM 6)
  );
$$;
REVOKE ALL ON FUNCTION lula_in_room(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION lula_in_room(TEXT) TO authenticated;

DROP POLICY IF EXISTS "lula rooms: hear" ON realtime.messages;
CREATE POLICY "lula rooms: hear" ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.messages.extension IN ('broadcast', 'presence') AND public.lula_in_room((SELECT realtime.topic())));
DROP POLICY IF EXISTS "lula rooms: send" ON realtime.messages;
CREATE POLICY "lula rooms: send" ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (realtime.messages.extension IN ('broadcast', 'presence') AND public.lula_in_room((SELECT realtime.topic())));
