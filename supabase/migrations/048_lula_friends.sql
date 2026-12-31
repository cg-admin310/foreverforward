-- ============================================================================
-- 048: LULA friends, messages, and voice for friends only
--   - lula_friends: two teens who both said yes. Until then, only set phrases
--   - lula_messages: what friends type to each other. Kept 30 days
--   - lula_kids.messages: a new switch for parents. It starts OFF for everyone,
--     because nobody has said yes to typed messages before
--   - voice moves from the whole room to one channel for each pair of friends
--   - lula_reports.words: the messages a teen sent us with a report
--   - rooms: leaving gives your place back, and a full room lets go of anyone
--     who has been gone 3 minutes. Never more than eight
--   - lula_reports.about_id: which account a room report is about, because two
--     players can have the same player name
-- Additive and re-runnable, except that it closes the old whole-room voice
-- channel. Apply AFTER 045 and just BEFORE the new site goes live.
-- ============================================================================

ALTER TABLE lula_kids ADD COLUMN IF NOT EXISTS messages BOOLEAN NOT NULL DEFAULT false;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lula_kids_messages_need_friends') THEN
    ALTER TABLE lula_kids ADD CONSTRAINT lula_kids_messages_need_friends CHECK (friends OR NOT messages);
  END IF;
END $$;

-- A made-up id for one visit to one room. It's how a player points at someone
-- without either of them learning an account id.
ALTER TABLE lula_room_members ADD COLUMN IF NOT EXISTS handle UUID NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS idx_lula_room_handle ON lula_room_members(handle);

ALTER TABLE lula_reports ADD COLUMN IF NOT EXISTS words JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE lula_reports ADD COLUMN IF NOT EXISTS about_id UUID REFERENCES members(id) ON DELETE SET NULL;

-- Somebody who left keeps their row, so a report still says who was there. The
-- site sets seen_at every 20 seconds or so while they're in the room.
ALTER TABLE lula_room_members ADD COLUMN IF NOT EXISTS left_at TIMESTAMPTZ;
ALTER TABLE lula_room_members ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE OR REPLACE FUNCTION lula_join_room(p_code TEXT, p_member UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_school TEXT;
BEGIN
  SELECT school INTO v_school FROM lula_rooms WHERE code = p_code AND expires_at > NOW() FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF NOT EXISTS (SELECT 1 FROM lula_kids WHERE kid_id = p_member AND school = v_school) THEN RETURN 'school'; END IF;
  UPDATE lula_room_members SET seen_at = NOW() WHERE code = p_code AND member_id = p_member AND left_at IS NULL;
  IF FOUND THEN RETURN 'ok'; END IF;
  IF (SELECT COUNT(*) FROM lula_room_members WHERE code = p_code AND left_at IS NULL) >= 8 THEN
    -- They closed the page or lost their connection. Their place goes to whoever is asking.
    UPDATE lula_room_members SET left_at = NOW() WHERE (code, member_id) = (
      SELECT code, member_id FROM lula_room_members
      WHERE code = p_code AND left_at IS NULL AND seen_at < NOW() - INTERVAL '3 minutes' ORDER BY seen_at LIMIT 1);
    IF NOT FOUND THEN RETURN 'full'; END IF;
  END IF;
  INSERT INTO lula_room_members (code, member_id) VALUES (p_code, p_member)
    ON CONFLICT (code, member_id) DO UPDATE SET left_at = NULL, seen_at = NOW();
  RETURN 'ok';
END $$;

CREATE TABLE IF NOT EXISTS lula_friends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- The smaller id is always first, so two people can only have one row.
  a UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  b UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('asked', 'friends', 'no', 'ended', 'blocked')),
  -- Who did the last thing: asked, said no, ended it or blocked.
  by_id UUID NOT NULL,
  since TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (a < b),
  UNIQUE (a, b)
);
CREATE INDEX IF NOT EXISTS idx_lula_friends_b ON lula_friends(b);

CREATE TABLE IF NOT EXISTS lula_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pair UUID NOT NULL REFERENCES lula_friends(id) ON DELETE CASCADE,
  from_id UUID NOT NULL,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 240),
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  seen BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_lula_messages ON lula_messages(pair, id DESC);
CREATE INDEX IF NOT EXISTS idx_lula_messages_from ON lula_messages(from_id, at DESC);
CREATE INDEX IF NOT EXISTS idx_lula_messages_at ON lula_messages(at);

-- Server only.
ALTER TABLE lula_friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE lula_messages ENABLE ROW LEVEL SECURITY;

-- The school a teen may meet friends in right now, or null. The same checks a
-- room makes: 13 to 17, active, both kinds of yes on file, friends switched on.
CREATE OR REPLACE FUNCTION lula_may_meet(p_member UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT k.school
  FROM members m
  JOIN lula_kids k ON k.kid_id = m.id AND k.friends AND k.school <> 'elementary'
  JOIN net_orgs o ON o.slug = CASE k.school WHEN 'high' THEN 'lula-high' ELSE 'lula' END AND o.status = 'active'
  JOIN net_org_members om ON om.member_id = m.id AND om.org_id = o.id AND om.status = 'active'
  JOIN net_guardian_consents gc ON gc.member_id = m.id AND gc.org_id = o.id AND gc.status = 'confirmed'
  JOIN lula_parents p ON p.member_id = k.parent_id AND p.verified_at IS NOT NULL AND p.checked_at IS NOT NULL
  WHERE m.id = p_member AND m.is_active
    AND m.date_of_birth <= (CURRENT_DATE - INTERVAL '13 years')
    AND m.date_of_birth > (CURRENT_DATE - INTERVAL '18 years');
$$;

-- Realtime asks this before anyone hears or sends anything in a room.
CREATE OR REPLACE FUNCTION lula_in_room(p_topic TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_topic LIKE 'lula:%' AND EXISTS (
    SELECT 1 FROM lula_room_members rm
    JOIN lula_rooms r ON r.code = rm.code AND r.expires_at > NOW()
    WHERE rm.member_id = auth.uid() AND rm.code = SUBSTRING(p_topic FROM 6) AND rm.left_at IS NULL
      AND r.school = public.lula_may_meet(rm.member_id));
$$;
REVOKE ALL ON FUNCTION lula_in_room(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION lula_in_room(TEXT) TO authenticated;

-- Are these two in the same open room?
CREATE OR REPLACE FUNCTION lula_same_room(p_one UUID, p_two UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM lula_room_members x
    JOIN lula_room_members y ON y.code = x.code AND y.member_id = p_two AND y.left_at IS NULL
    JOIN lula_rooms r ON r.code = x.code AND r.expires_at > NOW()
    WHERE x.member_id = p_one AND x.left_at IS NULL);
$$;

-- May these friends type ('messages') or talk ('voice')? Both parents have to
-- have that switch on, and both teens have to still be allowed to meet.
CREATE OR REPLACE FUNCTION lula_pair_may(p_pair UUID, p_what TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM lula_friends f
    JOIN lula_kids ka ON ka.kid_id = f.a
    JOIN lula_kids kb ON kb.kid_id = f.b
    WHERE f.id = p_pair AND f.status = 'friends'
      AND CASE p_what WHEN 'messages' THEN ka.messages AND kb.messages WHEN 'voice' THEN ka.voice AND kb.voice ELSE false END
      AND public.lula_may_meet(f.a) = public.lula_may_meet(f.b));
$$;

-- "Add friend". It takes being in the same open room. Says 'asked' when the
-- other one blocked them or said no this week, so nobody finds out that way.
CREATE OR REPLACE FUNCTION lula_friend_ask(p_member UUID, p_handle UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_other UUID; v_a UUID; v_b UUID; f lula_friends;
BEGIN
  SELECT y.member_id INTO v_other FROM lula_room_members y
    JOIN lula_rooms r ON r.code = y.code AND r.expires_at > NOW()
    JOIN lula_room_members x ON x.code = y.code AND x.member_id = p_member AND x.left_at IS NULL
    WHERE y.handle = p_handle AND y.left_at IS NULL;
  IF v_other IS NULL OR v_other = p_member THEN RETURN 'gone'; END IF;
  IF lula_may_meet(p_member) IS NULL OR lula_may_meet(p_member) IS DISTINCT FROM lula_may_meet(v_other) THEN RETURN 'gone'; END IF;
  v_a := LEAST(p_member, v_other); v_b := GREATEST(p_member, v_other);
  -- One at a time for each person, so two asks at once can't both slip past the limits.
  PERFORM pg_advisory_xact_lock(hashtextextended('lula_friend:' || v_a::text || v_b::text, 0));
  SELECT * INTO f FROM lula_friends WHERE a = v_a AND b = v_b FOR UPDATE;
  IF f.status = 'friends' THEN RETURN 'friends'; END IF;
  IF f.status = 'blocked' AND f.by_id = p_member THEN RETURN 'blocked'; END IF;
  IF f.status = 'blocked' THEN RETURN 'asked'; END IF;
  IF f.status = 'asked' AND f.by_id = p_member THEN RETURN 'asked'; END IF;
  IF f.status = 'no' AND f.by_id <> p_member AND f.since > NOW() - INTERVAL '7 days' THEN RETURN 'asked'; END IF;
  IF (SELECT COUNT(*) FROM lula_friends WHERE p_member IN (a, b) AND status = 'friends') >= 50 THEN RETURN 'full'; END IF;
  -- They already asked you, so that's both of you.
  IF f.status = 'asked' THEN
    IF (SELECT COUNT(*) FROM lula_friends WHERE v_other IN (a, b) AND status = 'friends') >= 50 THEN RETURN 'full'; END IF;
    UPDATE lula_friends SET status = 'friends', by_id = p_member, since = NOW() WHERE id = f.id;
    RETURN 'friends';
  END IF;
  IF (SELECT COUNT(*) FROM lula_friends WHERE by_id = p_member AND status = 'asked') >= 15 THEN RETURN 'many'; END IF;
  INSERT INTO lula_friends (a, b, status, by_id) VALUES (v_a, v_b, 'asked', p_member)
    ON CONFLICT (a, b) DO UPDATE SET status = 'asked', by_id = p_member, since = NOW();
  RETURN 'asked';
END $$;

CREATE OR REPLACE FUNCTION lula_friend_answer(p_member UUID, p_pair UUID, p_yes BOOLEAN)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f lula_friends; v_other UUID;
BEGIN
  SELECT * INTO f FROM lula_friends WHERE id = p_pair AND p_member IN (a, b) FOR UPDATE;
  IF f.status IS DISTINCT FROM 'asked' OR f.by_id = p_member THEN RETURN 'gone'; END IF;
  v_other := CASE WHEN f.a = p_member THEN f.b ELSE f.a END;
  IF p_yes THEN
    IF lula_may_meet(p_member) IS NULL OR lula_may_meet(p_member) IS DISTINCT FROM lula_may_meet(v_other) THEN RETURN 'gone'; END IF;
    IF (SELECT COUNT(*) FROM lula_friends WHERE p_member IN (a, b) AND status = 'friends') >= 50
      OR (SELECT COUNT(*) FROM lula_friends WHERE v_other IN (a, b) AND status = 'friends') >= 50 THEN RETURN 'full'; END IF;
  END IF;
  UPDATE lula_friends SET status = CASE WHEN p_yes THEN 'friends' ELSE 'no' END, by_id = p_member, since = NOW() WHERE id = f.id;
  RETURN 'ok';
END $$;

-- Unfriend or block. The row and its messages stay for up to 30 days, so
-- ending a friendship can't wipe what a report needs. Neither teen sees them.
CREATE OR REPLACE FUNCTION lula_friend_end(p_member UUID, p_pair UUID, p_block BOOLEAN)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE lula_friends SET status = CASE WHEN p_block THEN 'blocked' ELSE 'ended' END, by_id = p_member, since = NOW()
    WHERE id = p_pair AND p_member IN (a, b) AND (status <> 'blocked' OR by_id = p_member);
  RETURN CASE WHEN FOUND THEN 'ok' ELSE 'gone' END;
END $$;

-- Your friends, and who's asking. `handle` is theirs in the room you share.
CREATE OR REPLACE FUNCTION lula_friend_list(p_member UUID, p_code TEXT)
RETURNS TABLE (id UUID, kind TEXT, save JSONB, handle UUID, can_type BOOLEAN, can_talk BOOLEAN, unread INT, last_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id,
    CASE WHEN f.status = 'friends' THEN 'friends' WHEN f.status = 'blocked' THEN 'blocked' WHEN f.by_id = p_member THEN 'sent' ELSE 'asking' END,
    jsonb_build_object('name', pr.save->'name', 'look', pr.save->'look', 'drone', pr.save->'drone'),
    (SELECT y.handle FROM lula_room_members y JOIN lula_room_members x ON x.code = y.code AND x.member_id = p_member AND x.left_at IS NULL
      JOIN lula_rooms r ON r.code = y.code AND r.expires_at > NOW() WHERE y.member_id = o.id AND y.code = p_code AND y.left_at IS NULL),
    public.lula_pair_may(f.id, 'messages'), public.lula_pair_may(f.id, 'voice'),
    CASE WHEN f.status = 'friends' THEN (SELECT COUNT(*)::int FROM lula_messages g WHERE g.pair = f.id AND g.from_id = o.id AND NOT g.seen AND g.at >= f.since) ELSE 0 END,
    (SELECT MAX(g.at) FROM lula_messages g WHERE g.pair = f.id AND g.at >= f.since)
  FROM lula_friends f
  CROSS JOIN LATERAL (SELECT CASE WHEN f.a = p_member THEN f.b ELSE f.a END AS id) o
  LEFT JOIN lula_progress pr ON pr.member_id = o.id
  WHERE p_member IN (f.a, f.b) AND (f.status IN ('friends', 'asked') OR (f.status = 'blocked' AND f.by_id = p_member))
    AND public.lula_may_meet(p_member) = public.lula_may_meet(o.id)
  ORDER BY 8 DESC NULLS LAST, f.since DESC;
$$;

CREATE OR REPLACE FUNCTION lula_message_send(p_member UUID, p_pair UUID, p_body TEXT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('lula_message:' || p_member::text, 0));
  IF NOT EXISTS (SELECT 1 FROM lula_friends WHERE id = p_pair AND p_member IN (a, b)) OR NOT lula_pair_may(p_pair, 'messages') THEN RETURN 'off'; END IF;
  IF (SELECT COUNT(*) FROM lula_messages WHERE from_id = p_member AND at > NOW() - INTERVAL '10 seconds') >= 6
    OR (SELECT COUNT(*) FROM lula_messages WHERE from_id = p_member AND at > NOW() - INTERVAL '1 day') >= 1000 THEN RETURN 'fast'; END IF;
  INSERT INTO lula_messages (pair, from_id, body) VALUES (p_pair, p_member, p_body);
  RETURN 'ok';
END $$;

-- The newest 60, and marks theirs as seen. Nothing from before you were friends.
CREATE OR REPLACE FUNCTION lula_message_read(p_member UUID, p_pair UUID)
RETURNS TABLE (id BIGINT, mine BOOLEAN, body TEXT, at TIMESTAMPTZ)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM lula_friends f WHERE f.id = p_pair AND p_member IN (f.a, f.b)) OR NOT lula_pair_may(p_pair, 'messages') THEN RETURN; END IF;
  UPDATE lula_messages g SET seen = true WHERE g.pair = p_pair AND g.from_id <> p_member AND NOT g.seen;
  RETURN QUERY SELECT * FROM (
    SELECT g.id, g.from_id = p_member, g.body, g.at FROM lula_messages g JOIN lula_friends f ON f.id = g.pair
    WHERE g.pair = p_pair AND g.at >= f.since AND g.at > NOW() - INTERVAL '30 days' ORDER BY g.id DESC LIMIT 60) t ORDER BY 1;
END $$;

-- A report about a friend takes the last 40 messages with it, whoever wrote them.
CREATE OR REPLACE FUNCTION lula_message_report(p_member UUID, p_pair UUID, p_reason TEXT, p_about TEXT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f lula_friends;
BEGIN
  SELECT * INTO f FROM lula_friends WHERE id = p_pair AND p_member IN (a, b);
  IF NOT FOUND THEN RETURN 'gone'; END IF;
  INSERT INTO lula_reports (room_code, reporter_id, members, about, reason, words)
  VALUES ('', p_member, jsonb_build_array(f.a, f.b), p_about, p_reason, COALESCE((
    SELECT jsonb_agg(jsonb_build_object('by', t.from_id, 'body', t.body, 'at', t.at) ORDER BY t.id)
    FROM (SELECT * FROM lula_messages WHERE pair = f.id ORDER BY id DESC LIMIT 40) t), '[]'::jsonb));
  RETURN 'ok';
END $$;

-- Run by the site's daily job. Messages go after 30 days, and so do ended friendships.
CREATE OR REPLACE FUNCTION lula_messages_sweep()
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n INT;
BEGIN
  DELETE FROM lula_messages WHERE at < NOW() - INTERVAL '30 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM lula_friends WHERE status IN ('ended', 'no', 'asked') AND since < NOW() - INTERVAL '30 days';
  RETURN n;
END $$;

-- Voice: one channel for each pair, "lulatalk:<friendship>". Realtime asks this
-- before anyone hears or sends a thing: friends, both switches on, same open room.
CREATE OR REPLACE FUNCTION lula_in_talk(p_topic TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_topic ~ '^lulatalk:[0-9a-f-]{36}$' AND EXISTS (
    SELECT 1 FROM lula_friends f
    WHERE f.id::text = SUBSTRING(p_topic FROM 10) AND auth.uid() IN (f.a, f.b)
      AND public.lula_pair_may(f.id, 'voice') AND public.lula_same_room(f.a, f.b));
$$;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_may_meet(UUID)', 'lula_same_room(UUID, UUID)', 'lula_pair_may(UUID, TEXT)', 'lula_friend_ask(UUID, UUID)', 'lula_friend_answer(UUID, UUID, BOOLEAN)', 'lula_friend_end(UUID, UUID, BOOLEAN)', 'lula_friend_list(UUID, TEXT)', 'lula_message_send(UUID, UUID, TEXT)', 'lula_message_read(UUID, UUID)', 'lula_message_report(UUID, UUID, TEXT, TEXT)', 'lula_messages_sweep()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', t);
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION lula_in_talk(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION lula_in_talk(TEXT) TO authenticated;

-- The old channel let everyone in a room talk. It's closed: voice is for friends.
DROP POLICY IF EXISTS "lula voice: hear" ON realtime.messages;
DROP POLICY IF EXISTS "lula voice: send" ON realtime.messages;
DROP POLICY IF EXISTS "lula talk: hear" ON realtime.messages;
CREATE POLICY "lula talk: hear" ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.messages.extension IN ('broadcast', 'presence') AND public.lula_in_talk((SELECT realtime.topic())));
DROP POLICY IF EXISTS "lula talk: send" ON realtime.messages;
CREATE POLICY "lula talk: send" ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (realtime.messages.extension IN ('broadcast', 'presence') AND public.lula_in_talk((SELECT realtime.topic())));
