-- ============================================================================
-- Migration 029: Listed classes
-- Description: An organization chooses, class by class, whether a class shows
--   in the public "Find a class" list on /network and the Enroll page.
--     - net_cohorts.listed: off by default, so nothing becomes public until
--       the organization turns it on in the class's settings.
--   The public list is read on the server with the service role
--   (lib/network/open-classes.ts) and shows only the course, the
--   organization's name, the dates and the schedule note.
--
-- Additive and re-runnable. Apply AFTER 028, by pasting into the Supabase SQL
-- editor. Until it's applied, the app treats every class as unlisted.
-- ============================================================================

ALTER TABLE net_cohorts ADD COLUMN IF NOT EXISTS listed BOOLEAN NOT NULL DEFAULT false;

-- The public list asks only for listed classes that are planned or running.
CREATE INDEX IF NOT EXISTS idx_net_cohorts_listed ON net_cohorts(listed, status) WHERE listed;
