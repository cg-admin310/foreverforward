-- ============================================================================
-- 045: Donated products, digital rewards and a real stockroom
--   - lula_offers, lula_offer_items: a company offers products on the website,
--     staff say yes, then count each box in
--   - lula_codes: movie tickets and discount codes. One code goes to one order,
--     and to the parent, never the kid
--   - lula_rewards: digital, where it sits, when it's running low, what it's
--     worth (staff only)
-- Additive and re-runnable. Apply AFTER 044, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

ALTER TABLE lula_rewards
  ADD COLUMN IF NOT EXISTS digital BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS low_at SMALLINT NOT NULL DEFAULT 3 CHECK (low_at BETWEEN 0 AND 1000),
  ADD COLUMN IF NOT EXISTS bin TEXT NOT NULL DEFAULT '',
  -- Our own estimate for one of them. Never shown to kids, never on a receipt.
  ADD COLUMN IF NOT EXISTS value_cents INTEGER NOT NULL DEFAULT 0 CHECK (value_cents >= 0);
-- Some companies would rather give quietly.
ALTER TABLE lula_partners ADD COLUMN IF NOT EXISTS show_name BOOLEAN NOT NULL DEFAULT true;

-- The old lists of kinds, ways to get it and reasons are longer now. Found by
-- what they check, so it doesn't matter what they were named.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conrelid::regclass::TEXT AS tbl, conname FROM pg_constraint
    WHERE contype = 'c' AND (
      (conrelid = 'lula_rewards'::regclass AND (pg_get_constraintdef(oid) LIKE '%sports%' OR pg_get_constraintdef(oid) LIKE '%ships%'))
      OR (conrelid = 'lula_orders'::regclass AND pg_get_constraintdef(oid) LIKE '%pickup%')
      OR (conrelid = 'lula_stock_moves'::regclass AND pg_get_constraintdef(oid) LIKE '%donated%'))
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I;', c.tbl, c.conname);
  END LOOP;
END $$;
ALTER TABLE lula_rewards ADD CONSTRAINT lula_rewards_kind_check CHECK (kind IN ('shoes', 'clothes', 'bags', 'hats', 'tickets', 'cards', 'tech', 'books', 'art', 'sports', 'care', 'deals', 'other'));
ALTER TABLE lula_rewards ADD CONSTRAINT lula_rewards_way_check CHECK (CASE WHEN digital THEN NOT ships AND NOT pickup ELSE ships OR pickup END);
ALTER TABLE lula_orders ADD CONSTRAINT lula_orders_how_check CHECK (how IN ('ship', 'pickup', 'digital'));
ALTER TABLE lula_stock_moves ADD CONSTRAINT lula_stock_moves_why_check CHECK (why IN ('donated', 'bought', 'count', 'damaged'));

CREATE TABLE IF NOT EXISTS lula_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id UUID NOT NULL REFERENCES lula_rewards(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (LENGTH(code) BETWEEN 3 AND 300),
  order_id UUID REFERENCES lula_orders(id) ON DELETE SET NULL,
  -- Set once it goes out. A used code never goes out again, even if the order
  -- it went to is erased.
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reward_id, code)
);

CREATE TABLE IF NOT EXISTS lula_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number BIGINT GENERATED ALWAYS AS IDENTITY,
  org TEXT NOT NULL,
  contact TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  how TEXT NOT NULL CHECK (how IN ('ship', 'dropoff', 'pickup', 'digital')),
  ready TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  show_name BOOLEAN NOT NULL DEFAULT true,
  -- new: nobody has answered. talking. yes: on its way to us. in: counted in. no.
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'talking', 'yes', 'in', 'no')),
  staff_note TEXT NOT NULL DEFAULT '',
  partner_id UUID REFERENCES lula_partners(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS lula_offer_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES lula_offers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'other' CHECK (kind IN ('shoes', 'clothes', 'bags', 'hats', 'tickets', 'cards', 'tech', 'books', 'art', 'sports', 'care', 'deals', 'other')),
  qty INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 100000),
  sizes TEXT NOT NULL DEFAULT '',
  condition TEXT NOT NULL DEFAULT 'new' CHECK (condition IN ('new', 'like_new')),
  -- What they say one is worth.
  value_cents INTEGER NOT NULL DEFAULT 0 CHECK (value_cents >= 0),
  -- How many we've counted in so far.
  got INTEGER NOT NULL DEFAULT 0 CHECK (got >= 0)
);
CREATE INDEX IF NOT EXISTS idx_lula_offers ON lula_offers(status, created_at);
CREATE INDEX IF NOT EXISTS idx_lula_offer_items ON lula_offer_items(offer_id);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_codes', 'lula_offers', 'lula_offer_items'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- Says yes to an offer, and puts the company on the partner list.
CREATE OR REPLACE FUNCTION lula_accept_offer(p_offer UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o lula_offers%ROWTYPE;
  v_partner UUID;
BEGIN
  SELECT * INTO o FROM lula_offers x WHERE x.id = p_offer AND x.status IN ('new', 'talking') FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT p.id INTO v_partner FROM lula_partners p WHERE LOWER(p.name) = LOWER(o.org) ORDER BY p.created_at LIMIT 1;
  IF v_partner IS NULL THEN
    INSERT INTO lula_partners (name, contact, email, stage, show_name) VALUES (o.org, o.contact, o.email, 'yes', o.show_name) RETURNING id INTO v_partner;
  ELSE
    UPDATE lula_partners p SET stage = 'yes', show_name = o.show_name WHERE p.id = v_partner;
  END IF;
  UPDATE lula_offers x SET status = 'yes', partner_id = v_partner, updated_at = NOW() WHERE x.id = p_offer;
  RETURN true;
END $$;

-- Adds codes to a digital reward. Ones we already have are skipped. Says how many were new.
CREATE OR REPLACE FUNCTION lula_add_codes(p_reward UUID, p_codes TEXT[], p_why TEXT, p_partner UUID, p_note TEXT, p_by UUID)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_new INTEGER;
BEGIN
  PERFORM 1 FROM lula_rewards r WHERE r.id = p_reward AND r.digital;
  IF NOT FOUND THEN RETURN 0; END IF;
  INSERT INTO lula_codes (reward_id, code) SELECT p_reward, x FROM (SELECT DISTINCT TRIM(c) AS x FROM UNNEST(p_codes) AS c) d WHERE LENGTH(x) BETWEEN 3 AND 300
  ON CONFLICT (reward_id, code) DO NOTHING;
  GET DIAGNOSTICS v_new = ROW_COUNT;
  IF v_new > 0 THEN PERFORM lula_move_stock(p_reward, '', v_new, p_why, p_partner, p_note, p_by); END IF;
  RETURN v_new;
END $$;

-- Hands one unused code to an order a parent said yes to. Empty when there isn't one.
CREATE OR REPLACE FUNCTION lula_send_code(p_order UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o lula_orders%ROWTYPE;
  c lula_codes%ROWTYPE;
BEGIN
  SELECT * INTO o FROM lula_orders x WHERE x.id = p_order AND x.status = 'yes' AND x.how = 'digital' FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO c FROM lula_codes x WHERE x.reward_id = o.reward_id AND x.used_at IS NULL ORDER BY x.created_at, x.id LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN RETURN NULL; END IF;
  UPDATE lula_codes x SET used_at = NOW(), order_id = p_order WHERE x.id = c.id;
  UPDATE lula_orders x SET status = 'done', note = c.code, sent_at = NOW(), ended_at = NOW() WHERE x.id = p_order;
  RETURN c.code;
END $$;

-- Counts a box in: onto the shelf, into the history, and against what was offered.
-- p_counts is [{"size": "7", "qty": 4}]. Digital things come in as p_codes instead.
CREATE OR REPLACE FUNCTION lula_take_in(p_item UUID, p_reward UUID, p_counts JSONB, p_codes TEXT[], p_by UUID)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  i lula_offer_items%ROWTYPE;
  o lula_offers%ROWTYPE;
  c RECORD;
  v_in INTEGER := 0;
BEGIN
  SELECT * INTO i FROM lula_offer_items x WHERE x.id = p_item FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;
  SELECT * INTO o FROM lula_offers x WHERE x.id = i.offer_id AND x.status IN ('yes', 'in') FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;
  IF COALESCE(CARDINALITY(p_codes), 0) > 0 THEN
    v_in := lula_add_codes(p_reward, p_codes, 'donated', o.partner_id, 'Gift ' || o.number, p_by);
  ELSE
    FOR c IN SELECT COALESCE(x.size, '') AS size, x.qty FROM jsonb_to_recordset(p_counts) AS x(size TEXT, qty INTEGER) WHERE x.qty > 0 LOOP
      PERFORM lula_move_stock(p_reward, c.size, c.qty, 'donated', o.partner_id, 'Gift ' || o.number, p_by);
      v_in := v_in + c.qty;
    END LOOP;
  END IF;
  UPDATE lula_offer_items x SET got = x.got + v_in WHERE x.id = p_item;
  IF NOT EXISTS (SELECT 1 FROM lula_offer_items x WHERE x.offer_id = o.id AND x.got < x.qty) THEN
    UPDATE lula_offers x SET status = 'in', updated_at = NOW() WHERE x.id = o.id;
  END IF;
  RETURN v_in;
END $$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['lula_accept_offer(UUID)', 'lula_add_codes(UUID, TEXT[], TEXT, UUID, TEXT, UUID)', 'lula_send_code(UUID)', 'lula_take_in(UUID, UUID, JSONB, TEXT[], UUID)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated;', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role;', f);
  END LOOP;
END $$;
