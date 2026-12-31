-- ============================================================================
-- 048: A parent decides about real-life prizes
--   - lula_kids.prizes: starts off. While it's off, a kid can look and save up,
--     and can't ask. Elementary kids have it too
--   - lula_ask_reward: checks that switch, and keeps how the kid would like to
--     get it ("ship" or "pickup") for the parent to agree with or change. The
--     address still comes from the parent, never the kid
-- The old code still works after this runs, but real rewards stay closed for a
-- kid until their parent switches them on.
-- Additive and re-runnable. Apply AFTER 047, by pasting into the Supabase SQL
-- editor, and BEFORE the new code goes live.
-- ============================================================================

ALTER TABLE lula_kids ADD COLUMN IF NOT EXISTS prizes BOOLEAN NOT NULL DEFAULT false;

DROP FUNCTION IF EXISTS lula_ask_reward(UUID, UUID, TEXT);
CREATE OR REPLACE FUNCTION lula_ask_reward(p_kid UUID, p_reward UUID, p_size TEXT, p_how TEXT DEFAULT NULL)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r lula_rewards%ROWTYPE;
  v_school TEXT;
  v_prizes BOOLEAN;
  v_have INTEGER;
BEGIN
  SELECT k.school, k.prizes INTO v_school, v_prizes FROM lula_kids k JOIN lula_parents p ON p.member_id = k.parent_id
  WHERE k.kid_id = p_kid AND p.verified_at IS NOT NULL AND p.checked_at IS NOT NULL;
  IF v_school IS NULL THEN RETURN 'family'; END IF;
  IF NOT v_prizes THEN RETURN 'off'; END IF;
  INSERT INTO lula_wallets (member_id) VALUES (p_kid) ON CONFLICT DO NOTHING;
  -- One order at a time for each kid, so two taps can't spend the same points.
  PERFORM 1 FROM lula_wallets w WHERE w.member_id = p_kid FOR UPDATE;
  SELECT * INTO r FROM lula_rewards x WHERE x.id = p_reward AND x.status = 'open' AND v_school = ANY(x.schools);
  IF NOT FOUND THEN RETURN 'gone'; END IF;
  IF (SELECT COUNT(*) FROM lula_orders o WHERE o.kid_id = p_kid AND o.reward_id = p_reward AND o.status <> 'no') >= r.per_kid THEN RETURN 'limit'; END IF;
  SELECT GREATEST(0, w.earned + w.credits - w.spent - w.held) INTO v_have FROM lula_wallet(p_kid) w;
  IF v_have < r.points THEN RETURN 'points'; END IF;
  UPDATE lula_stock s SET qty = s.qty - 1 WHERE s.reward_id = p_reward AND s.size = p_size AND s.qty > 0;
  IF NOT FOUND THEN RETURN 'gone'; END IF;
  INSERT INTO lula_orders (kid_id, reward_id, title, size, points, how)
  VALUES (p_kid, p_reward, r.title, p_size, r.points, CASE WHEN p_how = 'ship' AND r.ships THEN 'ship' WHEN p_how = 'pickup' AND r.pickup THEN 'pickup' END);
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION lula_ask_reward(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION lula_ask_reward(UUID, UUID, TEXT, TEXT) TO service_role;
