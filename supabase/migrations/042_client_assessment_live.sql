-- ============================================================================
-- 042: The client assessment columns from 009, which never reached live
--   Staff adding a client still failed there after 041, because the app saves
--   these too. Adds only, same columns as 009. Re-runnable.
-- ============================================================================

ALTER TABLE msp_clients
  ADD COLUMN IF NOT EXISTS assessment_completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS assessment_data JSONB,
  ADD COLUMN IF NOT EXISTS current_it_spend_monthly NUMERIC,
  ADD COLUMN IF NOT EXISTS current_it_provider VARCHAR(255),
  ADD COLUMN IF NOT EXISTS support_type VARCHAR(50),
  ADD COLUMN IF NOT EXISTS has_it_staff BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS it_staff_count INTEGER,
  ADD COLUMN IF NOT EXISTS device_count INTEGER,
  ADD COLUMN IF NOT EXISTS server_count INTEGER,
  ADD COLUMN IF NOT EXISTS cloud_services TEXT[],
  ADD COLUMN IF NOT EXISTS current_tools TEXT[],
  ADD COLUMN IF NOT EXISTS pain_points TEXT[],
  ADD COLUMN IF NOT EXISTS top_priorities TEXT[],
  ADD COLUMN IF NOT EXISTS biggest_challenge TEXT,
  ADD COLUMN IF NOT EXISTS ideal_outcome TEXT,
  ADD COLUMN IF NOT EXISTS decision_timeline VARCHAR(50),
  ADD COLUMN IF NOT EXISTS budget_range VARCHAR(50),
  ADD COLUMN IF NOT EXISTS services_interested TEXT[];

NOTIFY pgrst, 'reload schema';
