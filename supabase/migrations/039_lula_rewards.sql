-- ============================================================================
-- 039: Lula points, rewards and book reports
--   - lula_wallets: what a player earned by playing and learning on their own,
--     and what they spent in the arcade and the mall. Earning has a daily
--     limit, so a changed browser can't make points
--   - lula_credits: points for things Forever Forward can see for itself:
--     tutoring sessions, class lessons, finished classes, book reports
--   - lula_partners: companies that donate things for kids to earn
--   - lula_rewards, lula_stock, lula_stock_moves: what's on the shelves
--   - lula_orders: a kid asks, their parent or guardian says yes and says where
--     it goes, staff pack it
--   - lula_book_reports: turned in by a kid, read by staff
-- Additive and re-runnable. Apply AFTER 038, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS lula_wallets (
  member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  earned INTEGER NOT NULL DEFAULT 0 CHECK (earned >= 0),
  spent INTEGER NOT NULL DEFAULT 0 CHECK (spent >= 0),
  -- How much of today's limit is used. Los Angeles time.
  day DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'America/Los_Angeles')::DATE,
  day_earned INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_credits (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('session', 'lesson', 'course', 'report')),
  -- What it was for. The same thing never pays twice.
  ref TEXT NOT NULL,
  points INTEGER NOT NULL CHECK (points > 0),
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (member_id, kind, ref)
);

CREATE TABLE IF NOT EXISTS lula_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  -- asked: we reached out. talking. yes: they're donating. paused.
  stage TEXT NOT NULL DEFAULT 'asked' CHECK (stage IN ('asked', 'talking', 'yes', 'paused')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  about TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'other' CHECK (kind IN ('clothes', 'tech', 'books', 'art', 'sports', 'other')),
  points INTEGER NOT NULL CHECK (points BETWEEN 1 AND 100000),
  schools TEXT[] NOT NULL DEFAULT '{elementary,middle,high}',
  partner_id UUID REFERENCES lula_partners(id) ON DELETE SET NULL,
  -- The same thing in the game's mall, like "top:8". Empty for most.
  wear TEXT NOT NULL DEFAULT '' CHECK (wear ~ '^$|^(top|bottom|shoes|extra):[0-9]{1,2}$'),
  photo_path TEXT,
  per_kid SMALLINT NOT NULL DEFAULT 1 CHECK (per_kid BETWEEN 1 AND 20),
  ships BOOLEAN NOT NULL DEFAULT true,
  pickup BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ships OR pickup)
);

-- How many are left, by size. An empty size means it only comes one way.
CREATE TABLE IF NOT EXISTS lula_stock (
  reward_id UUID NOT NULL REFERENCES lula_rewards(id) ON DELETE CASCADE,
  size TEXT NOT NULL DEFAULT '',
  qty INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
  PRIMARY KEY (reward_id, size)
);
CREATE TABLE IF NOT EXISTS lula_stock_moves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id UUID NOT NULL REFERENCES lula_rewards(id) ON DELETE CASCADE,
  size TEXT NOT NULL DEFAULT '',
  qty INTEGER NOT NULL CHECK (qty <> 0),
  why TEXT NOT NULL CHECK (why IN ('donated', 'bought', 'count')),
  partner_id UUID REFERENCES lula_partners(id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  made_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lula_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number BIGINT GENERATED ALWAYS AS IDENTITY,
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES lula_rewards(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  size TEXT NOT NULL DEFAULT '',
  points INTEGER NOT NULL CHECK (points > 0),
  -- asked: waiting on the parent. yes: ready to pack. sent: shipped, or waiting
  -- at the event. no: called off, and the points went back.
  status TEXT NOT NULL DEFAULT 'asked' CHECK (status IN ('asked', 'yes', 'sent', 'done', 'no')),
  how TEXT CHECK (how IN ('ship', 'pickup')),
  -- Typed by the parent, never the kid. Erased when the order is done.
  ship_to TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  asked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  CHECK (status NOT IN ('yes', 'sent', 'done') OR how IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_lula_orders_kid ON lula_orders(kid_id, asked_at DESC);
CREATE INDEX IF NOT EXISTS idx_lula_orders_open ON lula_orders(status, asked_at) WHERE status IN ('asked', 'yes', 'sent');

CREATE TABLE IF NOT EXISTS lula_book_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  book TEXT NOT NULL,
  author TEXT NOT NULL,
  about TEXT NOT NULL,
  moment TEXT NOT NULL,
  think TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'approved', 'again')),
  -- A set reply, by number. Staff don't type to kids.
  reply SMALLINT,
  checked_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lula_book_reports ON lula_book_reports(status, created_at);
-- One report for each book.
CREATE UNIQUE INDEX IF NOT EXISTS idx_lula_book_reports_once ON lula_book_reports(kid_id, LOWER(book));

-- Server only: the app checks who is asking before it reads or writes these.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_wallets', 'lula_credits', 'lula_partners', 'lula_rewards', 'lula_stock', 'lula_stock_moves', 'lula_orders', 'lula_book_reports'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- Pays for what we can see for ourselves. Safe to run any number of times.
CREATE OR REPLACE FUNCTION lula_credit_sync(p_member UUID)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO lula_credits (member_id, kind, ref, points, at)
  SELECT sk.kid_id, 'session', s.id::TEXT, LEAST(120, s.minutes * 2), COALESCE(s.ended_at, NOW())
  FROM lula_session_kids sk JOIN lula_sessions s ON s.id = sk.session_id
  WHERE sk.kid_id = p_member AND sk.came AND s.status = 'done' AND s.counted = 'ok' AND s.minutes > 0
  UNION ALL
  SELECT e.member_id, 'lesson', e.id::TEXT || ':' || i.item, 30, NOW()
  FROM net_enrollments e JOIN net_orgs o ON o.id = e.org_id AND o.slug IN ('lula-elementary', 'lula', 'lula-high')
  CROSS JOIN LATERAL (SELECT DISTINCT jsonb_array_elements_text(e.completed_item_ids) AS item) i
  WHERE e.member_id = p_member AND e.access = 'active' AND jsonb_typeof(e.completed_item_ids) = 'array'
  UNION ALL
  SELECT e.member_id, 'course', e.id::TEXT, 250, COALESCE(e.completed_at, NOW())
  FROM net_enrollments e JOIN net_orgs o ON o.id = e.org_id AND o.slug IN ('lula-elementary', 'lula', 'lula-high')
  WHERE e.member_id = p_member AND e.status = 'completed'
  UNION ALL
  SELECT r.kid_id, 'report', r.id::TEXT, 150, r.updated_at
  FROM lula_book_reports r WHERE r.kid_id = p_member AND r.status = 'approved'
  ON CONFLICT (member_id, kind, ref) DO NOTHING;
$$;

-- What a player has. `held` is points in rewards they asked for or got.
CREATE OR REPLACE FUNCTION lula_wallet(p_member UUID)
RETURNS TABLE (earned INTEGER, credits INTEGER, spent INTEGER, held INTEGER)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT w.earned FROM lula_wallets w WHERE w.member_id = p_member), 0),
    COALESCE((SELECT SUM(c.points) FROM lula_credits c WHERE c.member_id = p_member), 0)::INTEGER,
    COALESCE((SELECT w.spent FROM lula_wallets w WHERE w.member_id = p_member), 0),
    COALESCE((SELECT SUM(o.points) FROM lula_orders o WHERE o.kid_id = p_member AND o.status <> 'no'), 0)::INTEGER;
$$;

-- Takes a browser's word for points earned, up to the day's limit. The first
-- time can bring more, for what they earned before they had an account.
CREATE OR REPLACE FUNCTION lula_wallet_save(p_member UUID, p_earned INTEGER, p_spent INTEGER)
RETURNS TABLE (earned INTEGER, credits INTEGER, spent INTEGER, held INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_today DATE := (NOW() AT TIME ZONE 'America/Los_Angeles')::DATE;
  w lula_wallets%ROWTYPE;
  v_add INTEGER;
BEGIN
  INSERT INTO lula_wallets AS x (member_id, earned, spent, day, day_earned)
  VALUES (p_member, LEAST(1000, GREATEST(0, p_earned)), 0, v_today, LEAST(500, GREATEST(0, p_earned)))
  ON CONFLICT (member_id) DO NOTHING;
  SELECT * INTO w FROM lula_wallets x WHERE x.member_id = p_member FOR UPDATE;
  IF w.day <> v_today THEN w.day_earned := 0; END IF;
  v_add := GREATEST(0, LEAST(p_earned - w.earned, 500 - w.day_earned));
  UPDATE lula_wallets x SET earned = x.earned + v_add, day = v_today, day_earned = w.day_earned + v_add,
    spent = GREATEST(x.spent, LEAST(p_spent, 100000000)), updated_at = NOW()
  WHERE x.member_id = p_member;
  PERFORM lula_credit_sync(p_member);
  RETURN QUERY SELECT * FROM lula_wallet(p_member);
END $$;

-- A kid asks for a reward. Sets one aside and holds the points, or says why not.
CREATE OR REPLACE FUNCTION lula_ask_reward(p_kid UUID, p_reward UUID, p_size TEXT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r lula_rewards%ROWTYPE;
  v_school TEXT;
  v_have INTEGER;
BEGIN
  SELECT k.school INTO v_school FROM lula_kids k JOIN lula_parents p ON p.member_id = k.parent_id
  WHERE k.kid_id = p_kid AND p.verified_at IS NOT NULL AND p.checked_at IS NOT NULL;
  IF v_school IS NULL THEN RETURN 'family'; END IF;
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
  INSERT INTO lula_orders (kid_id, reward_id, title, size, points) VALUES (p_kid, p_reward, r.title, p_size, r.points);
  RETURN 'ok';
END $$;

-- Calls an order off: it goes back on the shelf and the points go back.
CREATE OR REPLACE FUNCTION lula_cancel_order(p_order UUID, p_from TEXT[])
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o lula_orders%ROWTYPE;
BEGIN
  UPDATE lula_orders x SET status = 'no', ship_to = '', ended_at = NOW() WHERE x.id = p_order AND x.status = ANY(p_from) RETURNING * INTO o;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO lula_stock AS s (reward_id, size, qty) VALUES (o.reward_id, o.size, 1)
  ON CONFLICT (reward_id, size) DO UPDATE SET qty = s.qty + 1;
  RETURN true;
END $$;

-- Puts things on the shelf, or fixes a count, and writes down why.
CREATE OR REPLACE FUNCTION lula_move_stock(p_reward UUID, p_size TEXT, p_qty INTEGER, p_why TEXT, p_partner UUID, p_note TEXT, p_by UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO lula_stock (reward_id, size) VALUES (p_reward, p_size) ON CONFLICT DO NOTHING;
  UPDATE lula_stock s SET qty = s.qty + p_qty WHERE s.reward_id = p_reward AND s.size = p_size AND s.qty + p_qty >= 0;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO lula_stock_moves (reward_id, size, qty, why, partner_id, note, made_by) VALUES (p_reward, p_size, p_qty, p_why, p_partner, p_note, p_by);
  RETURN true;
END $$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['lula_credit_sync(UUID)', 'lula_wallet(UUID)', 'lula_wallet_save(UUID, INTEGER, INTEGER)', 'lula_ask_reward(UUID, UUID, TEXT)', 'lula_cancel_order(UUID, TEXT[])', 'lula_move_stock(UUID, TEXT, INTEGER, TEXT, UUID, TEXT, UUID)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated;', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role;', f);
  END LOOP;
END $$;
