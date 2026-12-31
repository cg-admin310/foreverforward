-- ============================================================================
-- 047: More than one grown-up for a kid
--   - lula_kid_adults: other adults a kid's parent invited, by email. "see"
--     follows along. "manage" is another parent or guardian, who can also change
--     things once Forever Forward has talked with them
--   - lula_kids.parent_id is still the parent who made the account. Only they
--     can invite, remove an adult, change the grade or delete the account
--   - what a kid may do still rests on that parent's own talk with us, so
--     nothing about rooms, messages or voice changes here
-- Additive and re-runnable. Apply AFTER 046, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS lula_kid_adults (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kid_id UUID NOT NULL REFERENCES lula_kids(kid_id) ON DELETE CASCADE,
  -- Where the invite went. Only an account that confirmed this address can say yes.
  email TEXT NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 5 AND 200),
  -- What the parent calls them.
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 60),
  can TEXT NOT NULL DEFAULT 'see' CHECK (can IN ('see', 'manage')),
  -- "ended" stays, so inviting the same address over and over can be slowed down.
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'yes', 'ended')),
  adult_id UUID REFERENCES members(id) ON DELETE CASCADE,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (kid_id, email),
  CHECK (status <> 'yes' OR adult_id IS NOT NULL),
  CHECK (kid_id <> adult_id)
);
CREATE INDEX IF NOT EXISTS idx_lula_kid_adults_adult ON lula_kid_adults(adult_id) WHERE status = 'yes';
CREATE INDEX IF NOT EXISTS idx_lula_kid_adults_email ON lula_kid_adults(email) WHERE status = 'invited';

-- Server only: the app checks who is asking before it reads or writes this.
ALTER TABLE lula_kid_adults ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lula_kid_adults FROM anon, authenticated;
