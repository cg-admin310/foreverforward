-- ============================================================================
-- 041: Columns the app uses that never reached the live project
--   008, 012 and 013 never ran on live, and 015 did. So on live:
--   - the "Find your program" assessment, new cohorts, and staff adding a lead
--     or a client all failed, because they save columns that weren't there
--   - lead scores were worked out and then dropped
-- This adds the missing columns to cohorts, leads, msp_clients and donations.
--
-- impact_metrics and donation_allocations came out differently on live (015)
-- and on databases built from 013. The app now reads the live design, so this
-- adds the live columns wherever they're missing. On live those lines do nothing.
--
-- Left out on purpose, because the app doesn't use them: donor_communications,
-- donation_impact_reports, and any change to donor_profiles (donor tiers are
-- now counted from the donations themselves).
-- Adds only: drops and renames nothing. Re-runnable, on either design.
-- ============================================================================

-- 008 ------------------------------------------------------------------------
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS total_weeks INTEGER DEFAULT 8;

-- 012 ------------------------------------------------------------------------
ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS assessment_data JSONB,
  ADD COLUMN IF NOT EXISTS assessment_completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS fit_score INTEGER,
  ADD COLUMN IF NOT EXISTS recommended_programs TEXT[],
  ADD COLUMN IF NOT EXISTS barriers TEXT[],
  ADD COLUMN IF NOT EXISTS support_needs TEXT[],
  ADD COLUMN IF NOT EXISTS readiness_level TEXT
    CHECK (readiness_level IS NULL OR readiness_level IN ('high', 'medium', 'low')),
  ADD COLUMN IF NOT EXISTS compliance_requirements TEXT[],
  ADD COLUMN IF NOT EXISTS disaster_recovery_status TEXT,
  ADD COLUMN IF NOT EXISTS growth_projection_users INTEGER,
  ADD COLUMN IF NOT EXISTS office_count INTEGER,
  ADD COLUMN IF NOT EXISTS remote_worker_percent INTEGER;

ALTER TABLE msp_clients
  ADD COLUMN IF NOT EXISTS compliance_requirements TEXT[],
  ADD COLUMN IF NOT EXISTS disaster_recovery_status TEXT,
  ADD COLUMN IF NOT EXISTS growth_projection_users INTEGER,
  ADD COLUMN IF NOT EXISTS office_count INTEGER,
  ADD COLUMN IF NOT EXISTS remote_worker_percent INTEGER;

-- 013, donations only --------------------------------------------------------
ALTER TABLE donations
  ADD COLUMN IF NOT EXISTS allocation JSONB,
  ADD COLUMN IF NOT EXISTS impact_tags TEXT[],
  ADD COLUMN IF NOT EXISTS impact_report_sent BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS impact_report_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS donor_tier TEXT,
  ADD COLUMN IF NOT EXISTS communication_preferences JSONB,
  ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS company_match_eligible BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS matched_amount DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS tax_receipt_sent BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS tax_receipt_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tax_receipt_number TEXT;

-- 015's design, for databases that got 013's instead -------------------------
ALTER TABLE impact_metrics
  ADD COLUMN IF NOT EXISTS metric_key TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS current_value DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS display_format TEXT DEFAULT 'number',
  ADD COLUMN IF NOT EXISTS suffix TEXT,
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

ALTER TABLE donation_allocations
  ADD COLUMN IF NOT EXISTS donation_id UUID REFERENCES donations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS allocation_type TEXT
    CHECK (allocation_type IN ('program', 'operations', 'services', 'events', 'general')),
  ADD COLUMN IF NOT EXISTS amount DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'allocated', 'spent', 'reported')),
  ADD COLUMN IF NOT EXISTS allocated_at TIMESTAMPTZ;

-- 015 filled in a sample "Certification rate: 85%" that nobody counted. The
-- impact page can read this table now and promises real numbers only, so hide
-- that sample. Only touches the row if it's exactly as 015 left it.
UPDATE impact_metrics SET is_public = false
WHERE metric_key = 'certification_rate' AND current_value = 85
  AND is_public AND updated_at = created_at;

NOTIFY pgrst, 'reload schema';
