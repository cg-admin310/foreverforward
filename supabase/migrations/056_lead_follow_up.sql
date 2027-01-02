-- ============================================================================
-- 056: A date to get back to a lead by
--   - leads.follow_up_date: staff set it on the lead's page. Home's "Waiting on
--     you" counts the ones that are due, and the leads list can show only those.
-- Additive and re-runnable. Apply AFTER 055, by pasting into the Supabase SQL
-- editor. The code works before this is run: the date box says it isn't ready
-- yet, and the waiting list leaves the row out.
-- ============================================================================
ALTER TABLE leads ADD COLUMN IF NOT EXISTS follow_up_date DATE;
CREATE INDEX IF NOT EXISTS idx_leads_follow_up_date ON leads (follow_up_date) WHERE follow_up_date IS NOT NULL;
