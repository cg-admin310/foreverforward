-- ============================================================================
-- Migration 023: Sponsor videos
-- Description: A sponsor can add a short sponsorship video (up to about 90
--   seconds, captioned). It shows on the sponsor's page inside a course and on
--   the public Sponsors page (/sponsors).
--     - net_sponsors.video_url: the YouTube or Vimeo link exactly as the admin
--       entered it. The app checks it (lib/actions/network/sponsors.ts) and
--       turns it into a privacy-enhanced embed when it shows it
--       (lib/network/video.ts).
--   The app keeps working before this runs: sponsors simply have no video.
--
-- Additive and re-runnable. Apply AFTER 022, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

ALTER TABLE net_sponsors ADD COLUMN IF NOT EXISTS video_url TEXT;
