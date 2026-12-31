-- ============================================================================
-- 052: Rooms for Sky Deck, 3rd to 5th grade, walled off from the teens
--   - lula_may_meet now answers 'deck' for a Sky Deck kid. Everything that puts
--     two players together compares that answer, so a Sky Deck kid only ever
--     meets Sky Deck kids, and a teen never can
--   - joining a room asks lula_may_meet too, not only which school they're in
--   - Sky Deck never types and never talks out loud, whatever any switch says
--   - a new switch of ours, 'deck', that STARTS CLOSED. While it's closed no
--     Sky Deck kid can meet anybody, and they can still play alone
--   - moving in or out of elementary switches friends, messages and voice off,
--     so a yes for one side never carries over to the other
-- Additive and re-runnable, and running it again never changes what's open.
-- Apply AFTER 051, by pasting into the Supabase SQL editor, and BEFORE the new
-- code goes live.
-- ============================================================================

ALTER TABLE lula_open DROP CONSTRAINT IF EXISTS lula_open_what_check;
ALTER TABLE lula_open ADD CONSTRAINT lula_open_what_check CHECK (what IN ('messages', 'voice', 'prizes', 'deck'));
INSERT INTO lula_open (what) VALUES ('deck') ON CONFLICT DO NOTHING;

-- The column says who a room is for.
ALTER TABLE lula_rooms DROP CONSTRAINT IF EXISTS lula_rooms_school_check;
ALTER TABLE lula_rooms ADD CONSTRAINT lula_rooms_school_check CHECK (school IN ('middle', 'high', 'deck'));

-- Who this player may meet right now: 'middle', 'high', 'deck', or null.
-- 13 to 17 for the two teen sides, as in 047. Sky Deck is 3rd to 5th grade and
-- 7 to 12 years old, so a 13 year old in 5th grade meets nobody.
CREATE OR REPLACE FUNCTION lula_may_meet(p_member UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE k.school WHEN 'elementary' THEN 'deck' ELSE k.school END
  FROM members m
  JOIN lula_kids k ON k.kid_id = m.id AND k.friends
  JOIN net_orgs o ON o.slug = CASE k.school WHEN 'high' THEN 'lula-high' WHEN 'middle' THEN 'lula' ELSE 'lula-elementary' END AND o.status = 'active'
  JOIN net_org_members om ON om.member_id = m.id AND om.org_id = o.id AND om.status = 'active'
  JOIN net_guardian_consents gc ON gc.member_id = m.id AND gc.org_id = o.id AND gc.status = 'confirmed'
  JOIN lula_parents p ON p.member_id = k.parent_id AND p.verified_at IS NOT NULL AND p.checked_at IS NOT NULL
  WHERE m.id = p_member AND m.is_active
    AND CASE WHEN k.school = 'elementary'
      THEN k.grade BETWEEN 3 AND 5 AND public.lula_is_open('deck')
        AND m.date_of_birth <= (CURRENT_DATE - INTERVAL '7 years')
        AND m.date_of_birth > (CURRENT_DATE - INTERVAL '13 years')
      ELSE m.date_of_birth <= (CURRENT_DATE - INTERVAL '13 years')
        AND m.date_of_birth > (CURRENT_DATE - INTERVAL '18 years') END;
$$;

-- As in 047, except that who the room is for has to be who you may meet.
CREATE OR REPLACE FUNCTION lula_join_room(p_code TEXT, p_member UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_school TEXT;
BEGIN
  SELECT school INTO v_school FROM lula_rooms WHERE code = p_code AND expires_at > NOW() FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF lula_may_meet(p_member) IS DISTINCT FROM v_school THEN RETURN 'school'; END IF;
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

-- As in 051, and never for Sky Deck.
CREATE OR REPLACE FUNCTION lula_pair_may(p_pair UUID, p_what TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.lula_is_open(p_what) AND EXISTS (
    SELECT 1 FROM lula_friends f
    JOIN lula_kids ka ON ka.kid_id = f.a
    JOIN lula_kids kb ON kb.kid_id = f.b
    WHERE f.id = p_pair AND f.status = 'friends'
      AND CASE p_what WHEN 'messages' THEN ka.messages AND kb.messages WHEN 'voice' THEN ka.voice AND kb.voice ELSE false END
      AND public.lula_may_meet(f.a) IN ('middle', 'high')
      AND public.lula_may_meet(f.a) = public.lula_may_meet(f.b));
$$;

-- Whatever asks for it, the site or somebody in the SQL editor.
CREATE OR REPLACE FUNCTION lula_kids_sides()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (OLD.grade <= 5) <> (NEW.grade <= 5) THEN
    NEW.friends := false; NEW.messages := false; NEW.voice := false;
    DELETE FROM lula_room_members WHERE member_id = NEW.kid_id;
  END IF;
  -- Kindergarten to 2nd grade has no rooms. Elementary has no typing or voice.
  IF NEW.grade < 3 THEN NEW.friends := false; END IF;
  IF NEW.grade <= 5 THEN NEW.messages := false; NEW.voice := false; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS lula_kids_sides ON lula_kids;
CREATE TRIGGER lula_kids_sides BEFORE INSERT OR UPDATE ON lula_kids FOR EACH ROW EXECUTE FUNCTION lula_kids_sides();

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_may_meet(UUID)', 'lula_join_room(TEXT, UUID)', 'lula_pair_may(UUID, TEXT)', 'lula_kids_sides()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', t);
  END LOOP;
END $$;
