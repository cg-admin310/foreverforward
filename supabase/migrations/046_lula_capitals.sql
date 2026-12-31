-- ============================================================================
-- 046: LULA is always written in capitals
--
-- The three schools' names and lines are shown on pages and in emails, and
-- they were saved as "Lula". Only the wording changes; slugs stay the same.
-- Safe to run more than once.
-- ============================================================================

UPDATE net_orgs
SET name = regexp_replace(name, '\mLula\M', 'LULA', 'g'),
    tagline = regexp_replace(tagline, '\mLula\M', 'LULA', 'g')
WHERE slug IN ('lula', 'lula-elementary', 'lula-high')
  AND (name ~ '\mLula\M' OR tagline ~ '\mLula\M');
