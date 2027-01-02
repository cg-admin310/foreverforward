-- ============================================================================
-- 057: Message safety
--   - a staff login that was turned off can no longer read anything as staff.
--     054 fixed four of the helper checks. This fixes the fifth, and the old
--     rules that look the person up in the staff list themselves
--   - program requests: people no longer read or add their own rows straight
--     from the database (the row carries staff notes). The site does it on the
--     server, after its checks
--   - LULA reports: a new kind, "worry", for when the site notices words that
--     sound like someone may be hurting
--   - a private place for files attached to Learning Network posts. Only the
--     site can hand one out, and only to someone in that group
-- Needs nothing from 054 to 056. Re-runnable.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM users WHERE id = auth.uid() AND is_active IS NOT FALSE;
$$;

-- Older rules (tickets, invoices, billing, donors) check the staff list with
-- the person's own rights. Someone turned off can't see their row any more, so
-- every one of those checks now says no.
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT TO authenticated USING (id = auth.uid() AND is_active IS NOT FALSE);

DROP POLICY IF EXISTS "Members read own memberships" ON public.program_memberships;
DROP POLICY IF EXISTS "Members request membership" ON public.program_memberships;

ALTER TABLE public.lula_reports DROP CONSTRAINT IF EXISTS lula_reports_reason_check;
ALTER TABLE public.lula_reports ADD CONSTRAINT lula_reports_reason_check
  CHECK (reason IN ('mean', 'private', 'unsafe', 'other', 'worry'));

-- Same size limit and kinds of file as the "network" bucket, but not public.
-- It has no access rules on purpose: only the server can read or write it.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
SELECT 'network-posts', 'network-posts', false, file_size_limit,
  array_remove(array_remove(array_remove(array_remove(allowed_mime_types, 'image/svg+xml'), 'application/msword'), 'application/vnd.ms-excel'), 'application/vnd.ms-powerpoint')
FROM storage.buckets WHERE id = 'network'
ON CONFLICT (id) DO UPDATE SET public = false;
