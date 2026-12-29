-- ============================================================================
-- 043: Donor records
--   What a receipt, a year-end statement and our own filings need, and
--   nothing that lets a gift be counted twice, lost, or made up.
--   - donations: when it was paid, refunds, how it was given, non-cash gifts,
--     anything given in return, the monthly plan's state
--   - every paid gift gets one receipt number, in order, for good
--   - donor_profiles holds contact details only. Totals are always added up
--     from donations, so the old running totals are no longer kept
--   - nobody writes a gift straight into the table. The app does it
-- Works with either design of donor_profiles (013 or 015). Adds only.
-- Re-runnable.
-- ============================================================================

ALTER TABLE donations
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS check_number TEXT,
  ADD COLUMN IF NOT EXISTS in_kind_description TEXT,
  ADD COLUMN IF NOT EXISTS benefit_description TEXT,
  ADD COLUMN IF NOT EXISTS benefit_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS refunded_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS stripe_invoice_id TEXT,
  ADD COLUMN IF NOT EXISTS subscription_status TEXT,
  ADD COLUMN IF NOT EXISTS test_mode BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS receipt_error TEXT,
  ADD COLUMN IF NOT EXISTS recorded_by UUID;

COMMENT ON COLUMN donations.in_kind_description IS 'Set for a non-cash gift. Then amount is only our own estimate: it never goes on the receipt.';
COMMENT ON COLUMN donations.test_mode IS 'Made with Stripe test keys. No money moved, so it is left out of every total.';

-- One row per monthly charge, however many times Stripe tells us.
CREATE UNIQUE INDEX IF NOT EXISTS donations_stripe_invoice_unique ON donations(stripe_invoice_id);
CREATE INDEX IF NOT EXISTS idx_donations_payment_intent ON donations(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_donations_subscription ON donations(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_donations_paid_at ON donations(paid_at DESC);

CREATE SEQUENCE IF NOT EXISTS donation_receipt_seq;

CREATE OR REPLACE FUNCTION number_paid_donation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.payment_status = 'succeeded' THEN
    NEW.paid_at := COALESCE(NEW.paid_at, NOW());
    NEW.tax_receipt_number := COALESCE(NEW.tax_receipt_number,
      CASE WHEN NEW.test_mode THEN 'TEST-' ELSE 'FF-' END
      || to_char(NEW.paid_at AT TIME ZONE 'America/Los_Angeles', 'YYYY') || '-'
      || lpad(nextval('donation_receipt_seq')::text, 5, '0'));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trigger_number_paid_donation ON donations;
CREATE TRIGGER trigger_number_paid_donation BEFORE INSERT OR UPDATE ON donations
  FOR EACH ROW EXECUTE FUNCTION number_paid_donation();

-- Keep one contact card per donor. A problem here must never stop a gift.
CREATE OR REPLACE FUNCTION save_donor_contact()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.payment_status <> 'succeeded' THEN RETURN NEW; END IF;
  BEGIN
    INSERT INTO donor_profiles AS p (email, first_name, last_name, phone, address_line1, address_line2, city, state, zip_code)
    VALUES (lower(trim(NEW.donor_email)), NEW.donor_first_name, NEW.donor_last_name, NEW.donor_phone,
      NEW.address_line1, NEW.address_line2, NEW.city, NEW.state, NEW.zip_code)
    -- Fill blanks only, so a correction staff made is never undone by the next gift.
    ON CONFLICT (email) DO UPDATE SET
      first_name = COALESCE(p.first_name, EXCLUDED.first_name),
      last_name = COALESCE(p.last_name, EXCLUDED.last_name),
      phone = COALESCE(p.phone, EXCLUDED.phone),
      address_line2 = CASE WHEN p.address_line1 IS NULL THEN EXCLUDED.address_line2 ELSE p.address_line2 END,
      city = CASE WHEN p.address_line1 IS NULL THEN EXCLUDED.city ELSE p.city END,
      state = CASE WHEN p.address_line1 IS NULL THEN EXCLUDED.state ELSE p.state END,
      zip_code = CASE WHEN p.address_line1 IS NULL THEN EXCLUDED.zip_code ELSE p.zip_code END,
      address_line1 = COALESCE(p.address_line1, EXCLUDED.address_line1);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Donor contact not saved for donation %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END $$;
-- Same name in 013 and 015. Both added to a running total on every update.
DROP TRIGGER IF EXISTS trigger_update_donor_profile ON donations;
DROP TRIGGER IF EXISTS trigger_save_donor_contact ON donations;
CREATE TRIGGER trigger_save_donor_contact AFTER INSERT OR UPDATE OF payment_status ON donations
  FOR EACH ROW EXECUTE FUNCTION save_donor_contact();
REVOKE ALL ON FUNCTION number_paid_donation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION save_donor_contact() FROM PUBLIC, anon, authenticated;

-- Which year-end statements went out
CREATE TABLE IF NOT EXISTS donor_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_email TEXT NOT NULL,
  year INTEGER NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  gift_count INTEGER NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_by UUID,
  UNIQUE (donor_email, year)
);
ALTER TABLE donor_statements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Super admins view donor_statements" ON donor_statements;
CREATE POLICY "Super admins view donor_statements" ON donor_statements FOR SELECT TO authenticated USING (is_super_admin());

-- Anyone could add a gift already marked paid. Gifts come in through the server only.
DROP POLICY IF EXISTS "Anyone can create donations" ON donations;

-- One card per person, however they typed their email
UPDATE donor_profiles p SET email = lower(trim(email))
  WHERE email <> lower(trim(email)) AND NOT EXISTS (SELECT 1 FROM donor_profiles o WHERE o.email = lower(trim(p.email)));

-- Gifts already here: their paid date is the day they came in. Giving them a
-- paid date also gives them a receipt number, oldest first, and a contact card.
DO $$
DECLARE d RECORD;
BEGIN
  FOR d IN SELECT id, created_at FROM donations WHERE payment_status = 'succeeded' AND (paid_at IS NULL OR tax_receipt_number IS NULL) ORDER BY created_at LOOP
    UPDATE donations SET paid_at = COALESCE(paid_at, d.created_at), payment_status = payment_status WHERE id = d.id;
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
