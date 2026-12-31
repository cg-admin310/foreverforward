-- ============================================================================
-- 051: LULA, calling friends over
--   - lula_calls: "come to where I am", from one friend to another. It lasts 90
--     seconds. There's no text in it: a room, a place, and maybe a job
--   - only for two teens who both said yes, whose parents still allow friends
--   - the friend chooses. Saying no is never shown to whoever called
-- Additive and re-runnable. Apply AFTER 048 and BEFORE the new site goes live.
-- ============================================================================

CREATE TABLE IF NOT EXISTS lula_calls (
  from_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  to_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  code TEXT NOT NULL REFERENCES lula_rooms(code) ON DELETE CASCADE,
  place TEXT NOT NULL CHECK (place ~ '^[a-z0-9]{2,12}$'),
  job TEXT NOT NULL DEFAULT '' CHECK (job ~ '^[a-z0-9-]{0,40}$'),
  seed BIGINT NOT NULL DEFAULT 0,
  began BIGINT NOT NULL DEFAULT 0,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (from_id, to_id)
);
CREATE INDEX IF NOT EXISTS idx_lula_calls_to ON lula_calls(to_id);
-- Server only.
ALTER TABLE lula_calls ENABLE ROW LEVEL SECURITY;

-- Call some friends to your room. 'ok' even when somebody just said no or was
-- called a moment ago, so nobody can tell. They aren't bothered again for a minute.
CREATE OR REPLACE FUNCTION lula_call_friends(p_member UUID, p_code TEXT, p_pairs UUID[], p_place TEXT, p_job TEXT DEFAULT '', p_seed BIGINT DEFAULT 0, p_began BIGINT DEFAULT 0)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lula_may_meet(p_member) IS NULL THEN RETURN 'off'; END IF;
  IF NOT EXISTS (SELECT 1 FROM lula_room_members rm JOIN lula_rooms r ON r.code = rm.code AND r.expires_at > NOW()
    WHERE rm.code = p_code AND rm.member_id = p_member AND rm.left_at IS NULL) THEN RETURN 'room'; END IF;
  DELETE FROM lula_calls WHERE from_id = p_member AND at < NOW() - INTERVAL '1 day';
  INSERT INTO lula_calls (from_id, to_id, code, place, job, seed, began)
    SELECT p_member, o.id, p_code, p_place, p_job, p_seed, p_began
    FROM lula_friends f CROSS JOIN LATERAL (SELECT CASE WHEN f.a = p_member THEN f.b ELSE f.a END AS id) o
    WHERE f.id = ANY(p_pairs) AND p_member IN (f.a, f.b) AND f.status = 'friends'
      AND lula_may_meet(o.id) = lula_may_meet(p_member)
  ON CONFLICT (from_id, to_id) DO UPDATE
    SET code = EXCLUDED.code, place = EXCLUDED.place, job = EXCLUDED.job, seed = EXCLUDED.seed, began = EXCLUDED.began, at = NOW(), answered = false
    WHERE lula_calls.at < NOW() - CASE WHEN lula_calls.answered THEN INTERVAL '60 seconds' ELSE INTERVAL '10 seconds' END;
  RETURN 'ok';
END $$;

-- Who's calling you right now. Gone if they left the room or you stopped being friends.
CREATE OR REPLACE FUNCTION lula_calls_for(p_member UUID)
RETURNS TABLE (id UUID, code TEXT, place TEXT, job TEXT, seed BIGINT, began BIGINT, at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id, c.code, c.place, c.job, c.seed, c.began, c.at
  FROM lula_calls c
  JOIN lula_friends f ON f.a = LEAST(c.from_id, c.to_id) AND f.b = GREATEST(c.from_id, c.to_id) AND f.status = 'friends'
  JOIN lula_rooms r ON r.code = c.code AND r.expires_at > NOW()
  JOIN lula_room_members rm ON rm.code = c.code AND rm.member_id = c.from_id AND rm.left_at IS NULL
  WHERE c.to_id = p_member AND NOT c.answered AND c.at > NOW() - INTERVAL '90 seconds'
    AND public.lula_may_meet(p_member) = public.lula_may_meet(c.from_id)
  ORDER BY c.at DESC;
$$;

-- Yes puts you in their room: 'ok', 'full' or 'gone'. Either way the call is over.
CREATE OR REPLACE FUNCTION lula_call_answer(p_member UUID, p_pair UUID, p_yes BOOLEAN)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code TEXT; v_said TEXT;
BEGIN
  IF p_yes THEN
    SELECT c.code INTO v_code FROM lula_calls_for(p_member) c WHERE c.id = p_pair;
    IF v_code IS NULL THEN RETURN 'gone'; END IF;
    v_said := lula_join_room(v_code, p_member);
    -- Still open, so they can try again when somebody leaves.
    IF v_said = 'full' THEN RETURN 'full'; END IF;
  END IF;
  -- A no keeps things quiet for a minute. After a yes, they can be called again right away.
  IF p_yes THEN
    DELETE FROM lula_calls c USING lula_friends f
      WHERE f.id = p_pair AND p_member IN (f.a, f.b) AND c.to_id = p_member AND c.from_id = CASE WHEN f.a = p_member THEN f.b ELSE f.a END;
  ELSE
    UPDATE lula_calls c SET answered = true, at = NOW() FROM lula_friends f
      WHERE f.id = p_pair AND p_member IN (f.a, f.b) AND c.to_id = p_member AND c.from_id = CASE WHEN f.a = p_member THEN f.b ELSE f.a END;
  END IF;
  RETURN CASE WHEN p_yes AND v_said <> 'ok' THEN 'gone' ELSE 'ok' END;
END $$;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_call_friends(UUID, TEXT, UUID[], TEXT, TEXT, BIGINT, BIGINT)', 'lula_calls_for(UUID)', 'lula_call_answer(UUID, UUID, BOOLEAN)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', t);
  END LOOP;
END $$;
