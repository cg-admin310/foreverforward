-- ============================================================================
-- 052: Our own off switches for typing, voice and real-life prizes
--   - lula_open: one row for each. All three START CLOSED. Staff open and close
--     them on the LULA staff page, and it works without a new release. A call already
--     going ends within about 30 seconds
--   - Closed wins over everything: every parent's switch, every friendship.
--     Nothing is deleted, so parents' answers are there when it opens again
--   - Closing prizes stops new asks AND a parent's yes, so nobody types an
--     address while it's closed. Saying no still works. Orders a parent already
--     said yes to can still be packed and sent
--   - Reports still work with typing closed
-- Additive and re-runnable, and running it again never changes what's open.
-- Apply AFTER 051, by pasting into the Supabase SQL editor, and BEFORE the new
-- code goes live.
-- ============================================================================

CREATE TABLE IF NOT EXISTS lula_open (
  what TEXT PRIMARY KEY CHECK (what IN ('messages', 'voice', 'prizes')),
  is_open BOOLEAN NOT NULL DEFAULT false,
  changed_at TIMESTAMPTZ,
  -- The staff member's name, as it was then.
  changed_by TEXT NOT NULL DEFAULT ''
);
-- Server only.
ALTER TABLE lula_open ENABLE ROW LEVEL SECURITY;
INSERT INTO lula_open (what) VALUES ('messages'), ('voice'), ('prizes') ON CONFLICT DO NOTHING;

-- A missing row counts as closed.
CREATE OR REPLACE FUNCTION lula_is_open(p_what TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT is_open FROM lula_open WHERE what = p_what), false);
$$;

-- The same as in 048, plus our own switch. Sending, reading, the friends list
-- and the voice channels all ask this one.
CREATE OR REPLACE FUNCTION lula_pair_may(p_pair UUID, p_what TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.lula_is_open(p_what) AND EXISTS (
    SELECT 1 FROM lula_friends f
    JOIN lula_kids ka ON ka.kid_id = f.a
    JOIN lula_kids kb ON kb.kid_id = f.b
    WHERE f.id = p_pair AND f.status = 'friends'
      AND CASE p_what WHEN 'messages' THEN ka.messages AND kb.messages WHEN 'voice' THEN ka.voice AND kb.voice ELSE false END
      AND public.lula_may_meet(f.a) = public.lula_may_meet(f.b));
$$;

-- Every new order and every parent's yes, however it's made.
CREATE OR REPLACE FUNCTION lula_orders_need_open()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (TG_OP = 'INSERT' OR (OLD.status = 'asked' AND NEW.status = 'yes')) AND NOT lula_is_open('prizes') THEN
    RAISE EXCEPTION 'lula_prizes_closed';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS lula_orders_need_open ON lula_orders;
CREATE TRIGGER lula_orders_need_open BEFORE INSERT OR UPDATE ON lula_orders FOR EACH ROW EXECUTE FUNCTION lula_orders_need_open();

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_is_open(TEXT)', 'lula_pair_may(UUID, TEXT)', 'lula_orders_need_open()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', t);
  END LOOP;
END $$;
