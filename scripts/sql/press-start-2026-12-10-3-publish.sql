-- Publish Press Start (2026-12-10). Run on live through the dashboard SQL editor.
-- Unshared, so it stays out of partners' course builders: Forever Forward leads it first.
begin;
update net_courses c
   set status = 'published', is_shared = false, public_syllabus = true,
       cover_image_url = '/images/network/labs/gaming-pc.jpg'
  from net_orgs g
 where g.id = c.org_id and g.is_host and c.slug = 'press-start' and c.status = 'draft';
update net_offerings o
   set status = 'active'
  from net_courses c, net_orgs g
 where o.course_id = c.id and o.org_id = g.id and g.is_host and c.org_id = g.id
   and c.slug = 'press-start' and o.status = 'inactive';
commit;
