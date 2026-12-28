-- ============================================================================
-- 040: Event sign-ups and tickets
--   003, 006 and 014 never reached the live project, so every event sign-up
--   failed there: the app saves a check-in code the table had no column for.
--   - event_attendees: payment, refund, check-in code and party columns
--   - ticket types, add-ons, order items, check-in log and tables, staff only
--   - settle_event_order: marks an order paid once and counts its seats once,
--     however many times Stripe tells us. A free order gets no seat if full
--   - nobody writes a registration straight into the table. The app does it
-- Left out on purpose, because nothing reads them: event_analytics,
-- event_feedback and the event_live_stats view.
-- Adds only. Re-runnable, with or without 003, 006 and 014.
-- ============================================================================

ALTER TABLE event_attendees
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS payment_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_notes TEXT,
  ADD COLUMN IF NOT EXISTS refund_amount DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS refund_reason TEXT,
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS checked_out_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS qr_code_token TEXT,
  ADD COLUMN IF NOT EXISTS check_in_method TEXT,
  ADD COLUMN IF NOT EXISTS check_in_notes TEXT,
  ADD COLUMN IF NOT EXISTS checked_in_by UUID,
  ADD COLUMN IF NOT EXISTS guests_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS guests_checked_in INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS guest_names TEXT[],
  ADD COLUMN IF NOT EXISTS party_size INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS table_number TEXT,
  ADD COLUMN IF NOT EXISTS seat_assignment TEXT,
  ADD COLUMN IF NOT EXISTS is_vip BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_donor BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_walk_up BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_sponsor BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS badge_printed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS badge_printed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS opt_in_communications BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS registration_source TEXT DEFAULT 'website';

CREATE UNIQUE INDEX IF NOT EXISTS event_attendees_qr_code_token_unique ON event_attendees(qr_code_token);
CREATE INDEX IF NOT EXISTS idx_event_attendees_event_payment ON event_attendees(event_id, payment_status);

CREATE TABLE IF NOT EXISTS event_ticket_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  quantity_available INTEGER,
  quantity_sold INTEGER DEFAULT 0,
  max_per_order INTEGER DEFAULT 10,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  stripe_price_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  quantity_available INTEGER,
  quantity_sold INTEGER DEFAULT 0,
  max_per_order INTEGER DEFAULT 5,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  applicable_ticket_types TEXT[],
  stripe_price_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendee_id UUID NOT NULL REFERENCES event_attendees(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  ticket_type_id UUID REFERENCES event_ticket_types(id) ON DELETE SET NULL,
  addon_id UUID REFERENCES event_addons(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_checkin_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id UUID REFERENCES event_attendees(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN (
    'check_in', 'check_out', 'guest_check_in', 'guest_check_out', 'badge_print', 'table_assign',
    'walk_up_register', 'payment_received', 'vip_upgrade', 'note_added', 'refund_issued')),
  method TEXT,
  performed_by UUID,
  notes TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  table_number TEXT NOT NULL,
  table_name TEXT,
  capacity INTEGER DEFAULT 8,
  seats_filled INTEGER DEFAULT 0,
  section TEXT,
  location_notes TEXT,
  is_vip BOOLEAN DEFAULT false,
  is_reserved BOOLEAN DEFAULT false,
  reserved_for TEXT,
  is_full BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (event_id, table_number)
);

CREATE INDEX IF NOT EXISTS idx_ticket_types_event ON event_ticket_types(event_id);
CREATE INDEX IF NOT EXISTS idx_addons_event ON event_addons(event_id);
CREATE INDEX IF NOT EXISTS idx_order_items_attendee ON event_order_items(attendee_id);
CREATE INDEX IF NOT EXISTS idx_checkin_log_event ON event_checkin_log(event_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_checkin_log_attendee ON event_checkin_log(attendee_id);

-- Row security. The public pages read these on the server, so only event staff
-- need a way in.
DROP POLICY IF EXISTS "Public can view active ticket types" ON event_ticket_types;
DROP POLICY IF EXISTS "Admins can manage ticket types" ON event_ticket_types;
DROP POLICY IF EXISTS "Public can view active addons" ON event_addons;
DROP POLICY IF EXISTS "Admins can manage addons" ON event_addons;
DROP POLICY IF EXISTS "Users can view own order items" ON event_order_items;
DROP POLICY IF EXISTS "Admins can manage order items" ON event_order_items;
DROP POLICY IF EXISTS "Staff manage event_checkin_log" ON event_checkin_log;
DROP POLICY IF EXISTS "Staff manage event_tables" ON event_tables;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['event_ticket_types', 'event_addons', 'event_order_items', 'event_checkin_log', 'event_tables'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Event staff manage %s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "Event staff manage %s" ON %I FOR ALL TO authenticated USING (is_event_coordinator_or_higher()) WITH CHECK (is_event_coordinator_or_higher())', t, t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['event_ticket_types', 'event_addons', 'event_tables'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'update_' || t || '_updated_at', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', 'update_' || t || '_updated_at', t);
  END LOOP;
END $$;
DROP TRIGGER IF EXISTS update_ticket_types_updated_at ON event_ticket_types;
DROP TRIGGER IF EXISTS update_addons_updated_at ON event_addons;

-- Anyone could add a registration already marked paid, with their own check-in
-- code, and be let in at the door. Sign-ups go through the server only.
DROP POLICY IF EXISTS "Anyone can register for events" ON event_attendees;
DROP POLICY IF EXISTS "Authenticated can register" ON event_attendees;
DROP POLICY IF EXISTS "Event staff add attendees" ON event_attendees;
CREATE POLICY "Event staff add attendees" ON event_attendees FOR INSERT TO authenticated
  WITH CHECK (is_event_coordinator_or_higher());

-- Mark guests who have given before
CREATE OR REPLACE FUNCTION check_attendee_is_donor()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM donations WHERE lower(donor_email) = lower(NEW.email) AND payment_status IN ('succeeded', 'completed')) THEN
    NEW.is_donor := true;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trigger_check_donor ON event_attendees;
CREATE TRIGGER trigger_check_donor BEFORE INSERT ON event_attendees
  FOR EACH ROW EXECUTE FUNCTION check_attendee_is_donor();

-- Keep the check-in timeline
CREATE OR REPLACE FUNCTION log_checkin_activity()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.checked_in IS TRUE AND OLD.checked_in IS NOT TRUE THEN
    INSERT INTO event_checkin_log (event_id, attendee_id, action, method, performed_by, metadata)
    VALUES (NEW.event_id, NEW.id, 'check_in', NEW.check_in_method, NEW.checked_in_by, jsonb_build_object(
      'ticket_quantity', NEW.ticket_quantity, 'guests_count', NEW.guests_count, 'is_vip', NEW.is_vip, 'is_donor', NEW.is_donor));
  END IF;
  IF NEW.badge_printed IS TRUE AND OLD.badge_printed IS NOT TRUE THEN
    INSERT INTO event_checkin_log (event_id, attendee_id, action, metadata)
    VALUES (NEW.event_id, NEW.id, 'badge_print', jsonb_build_object('printed_at', NOW()));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trigger_log_checkin ON event_attendees;
CREATE TRIGGER trigger_log_checkin AFTER UPDATE ON event_attendees
  FOR EACH ROW EXECUTE FUNCTION log_checkin_activity();

REVOKE ALL ON FUNCTION check_attendee_is_donor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION log_checkin_activity() FROM PUBLIC, anon, authenticated;

-- 'settled' the first time, 'already' after that, 'full' when a free order
-- finds no room, 'missing' when there is no such order. A paid order always
-- settles: the money has already moved.
CREATE OR REPLACE FUNCTION settle_event_order(p_attendee UUID, p_intent TEXT DEFAULT NULL, p_method TEXT DEFAULT NULL)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  a event_attendees%ROWTYPE;
  e events%ROWTYPE;
  seats INTEGER;
BEGIN
  SELECT * INTO a FROM event_attendees WHERE id = p_attendee;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  -- One order at a time per event, then look again
  SELECT * INTO e FROM events WHERE id = a.event_id FOR UPDATE;
  SELECT * INTO a FROM event_attendees WHERE id = p_attendee FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;

  IF a.payment_status IN ('paid', 'refunded') THEN
    UPDATE event_attendees SET
      stripe_payment_intent_id = COALESCE(stripe_payment_intent_id, p_intent),
      payment_method = COALESCE(payment_method, p_method)
    WHERE id = p_attendee
      AND ((stripe_payment_intent_id IS NULL AND p_intent IS NOT NULL) OR (payment_method IS NULL AND p_method IS NOT NULL));
    RETURN 'already';
  END IF;

  seats := GREATEST(COALESCE(a.ticket_quantity, 1), 1);
  IF COALESCE(a.total_paid, 0) = 0 THEN
    IF e.capacity IS NOT NULL AND e.capacity > 0 AND COALESCE(e.tickets_sold, 0) + seats > e.capacity THEN RETURN 'full'; END IF;
    IF EXISTS (
      SELECT 1 FROM event_ticket_types t
      JOIN (SELECT ticket_type_id, SUM(quantity) q FROM event_order_items WHERE attendee_id = p_attendee GROUP BY 1) o ON o.ticket_type_id = t.id
      WHERE t.quantity_available IS NOT NULL AND COALESCE(t.quantity_sold, 0) + o.q > t.quantity_available
    ) OR EXISTS (
      SELECT 1 FROM event_addons x
      JOIN (SELECT addon_id, SUM(quantity) q FROM event_order_items WHERE attendee_id = p_attendee GROUP BY 1) o ON o.addon_id = x.id
      WHERE x.quantity_available IS NOT NULL AND COALESCE(x.quantity_sold, 0) + o.q > x.quantity_available
    ) THEN RETURN 'full'; END IF;
  END IF;

  UPDATE event_attendees SET
    payment_status = 'paid',
    payment_date = NOW(),
    stripe_payment_intent_id = COALESCE(p_intent, stripe_payment_intent_id),
    payment_method = COALESCE(p_method, payment_method)
  WHERE id = p_attendee;
  UPDATE events SET tickets_sold = COALESCE(tickets_sold, 0) + seats WHERE id = a.event_id;
  UPDATE event_ticket_types t SET quantity_sold = COALESCE(t.quantity_sold, 0) + o.q
    FROM (SELECT ticket_type_id, SUM(quantity)::INTEGER q FROM event_order_items WHERE attendee_id = p_attendee GROUP BY 1) o
    WHERE t.id = o.ticket_type_id;
  UPDATE event_addons x SET quantity_sold = COALESCE(x.quantity_sold, 0) + o.q
    FROM (SELECT addon_id, SUM(quantity)::INTEGER q FROM event_order_items WHERE attendee_id = p_attendee GROUP BY 1) o
    WHERE x.id = o.addon_id;
  RETURN 'settled';
END $$;
REVOKE ALL ON FUNCTION settle_event_order(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION settle_event_order(UUID, TEXT, TEXT) TO service_role;

NOTIFY pgrst, 'reload schema';
