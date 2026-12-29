-- 044: Tech Ready Youth and Press Start in Lula.
--
-- Teens find these two classes in Lula now, so Lula's middle and high schools
-- offer them, taught as a class. Only adds; the offerings other organizations
-- have, and everyone already in a class, stay as they are. Safe to run again:
-- an offering that's already there is left alone.
--
-- Ages 13 and up, and joining only through a class, are enforced in the app
-- (enrollInto in lib/actions/network/learning.ts).

INSERT INTO net_offerings (org_id, course_id, delivery, price_cents, status)
SELECT o.id, c.id, 'instructor_led', 0, 'active'
FROM net_orgs o
CROSS JOIN net_courses c
JOIN net_orgs h ON h.id = c.org_id AND h.is_host
WHERE o.slug IN ('lula', 'lula-high')
  AND c.slug IN ('tech-ready-youth', 'press-start')
ON CONFLICT (org_id, course_id) DO NOTHING;
