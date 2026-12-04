-- ============================================================================
-- Migration 025: Sponsorship packets as personal pages
-- Description: Someone who asks for the sponsorship packet on
--   /get-involved/sponsor now gets a private page of their own, at
--   /packet/<key>. It shares the private-pages table with the sponsor
--   proposals (migration 024):
--     - sponsor_proposals.kind: 'printer' (a proposal to a printer maker) or
--       'packet' (a person's sponsorship packet).
--     - sponsor_settings: private settings for those pages. The row
--       'packet-amounts' holds the suggested gift for each option in
--       lib/data/sponsorship.ts. Amounts are never in the code or on public
--       pages.
--   Nobody reads either table from the browser: RLS is on with no policies,
--   and the pages read them on the server with the service role.
--
-- Additive and re-runnable. Apply AFTER 024, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

ALTER TABLE sponsor_proposals ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'printer';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sponsor_proposals_kind_check') THEN
    ALTER TABLE sponsor_proposals ADD CONSTRAINT sponsor_proposals_kind_check CHECK (kind IN ('printer', 'packet'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS sponsor_settings (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE sponsor_settings ENABLE ROW LEVEL SECURITY;
