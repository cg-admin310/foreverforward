-- ============================================================================
-- 055: A parent decides about listening when their kid reads out loud
--   - lula_kids.listen: starts off. It's only needed on devices that can't turn
--     speech into words by themselves, where the browser's maker may get the
--     sound. We never receive or keep the sound, on any device
-- Additive and re-runnable. Apply AFTER 054, by pasting into the Supabase SQL
-- editor, and BEFORE the new code goes live.
-- ============================================================================
ALTER TABLE lula_kids ADD COLUMN IF NOT EXISTS listen BOOLEAN NOT NULL DEFAULT false;
