-- ============================================================================
-- 047: The Father Forward Project's summary fits everyone in the class
--
-- The class is for fathers and other adults, but its summary promised
-- "another man checking in on you". Only that wording changes.
-- Safe to run more than once.
-- ============================================================================

UPDATE net_courses
SET summary = replace(summary, 'with another man checking in on you every week', 'with someone from your class checking in on you every week')
WHERE slug = 'father-forward-project'
  AND summary LIKE '%with another man checking in on you every week%';
