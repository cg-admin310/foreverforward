-- ============================================================================
-- Migration 024: Sponsor proposals
-- Description: Private pitch pages for prospective sponsors, at
--   /proposals/<key>. Each row is one page: its random key, the company it's
--   for, the tailored content as JSON, an on/off switch, and how often it has
--   been opened.
--     - The content lives here, not in the code, because the code is public.
--     - Nobody reads this table from the browser: RLS is on with no policies,
--       and the page reads it on the server with the service role
--       (lib/proposals/data.ts).
--     - first_opened_at is set the first time a real reader stays on the page
--       (lib/actions/proposals.ts), which also emails the foundation inbox.
--
-- Additive and re-runnable. Apply AFTER 023, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS sponsor_proposals (
  key TEXT PRIMARY KEY CHECK (key ~ '^[a-z0-9-]{8,80}$'),
  company TEXT NOT NULL,
  data JSONB NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  views INTEGER NOT NULL DEFAULT 0,
  first_opened_at TIMESTAMPTZ,
  last_opened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE sponsor_proposals ENABLE ROW LEVEL SECURITY;

-- Counts a real open in one statement and says whether it was the first, so
-- two readers at once can't both trigger the "first open" email.
CREATE OR REPLACE FUNCTION sponsor_proposal_opened(p_key TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  was_first BOOLEAN;
BEGIN
  UPDATE sponsor_proposals
     SET views = views + 1,
         last_opened_at = NOW(),
         first_opened_at = COALESCE(first_opened_at, NOW())
   WHERE key = p_key AND active
  RETURNING (first_opened_at = last_opened_at) INTO was_first;
  RETURN COALESCE(was_first, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION sponsor_proposal_opened(TEXT) FROM PUBLIC, anon, authenticated;
