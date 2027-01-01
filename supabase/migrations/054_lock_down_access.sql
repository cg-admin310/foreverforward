-- Closes ways to reach the database around the site. The site itself writes
-- through the server, so none of these rules are used by any page.

-- Staff could change any column on their own row, including their role.
-- Staff accounts are changed by a super admin.
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;

-- Anyone with the public key could add rows straight to these tables, past the
-- forms' checks. The forms save through the server.
DROP POLICY IF EXISTS "Anonymous can submit leads" ON public.leads;
DROP POLICY IF EXISTS "Anonymous can submit enrollment" ON public.participants;
DROP POLICY IF EXISTS "Anyone can subscribe" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Authenticated can subscribe" ON public.newsletter_subscribers;

-- "Signed in" includes learners, parents and kids. These are for staff.
DROP POLICY IF EXISTS "Authenticated users can create activities" ON public.activities;
DROP POLICY IF EXISTS "Staff can create activities" ON public.activities;
CREATE POLICY "Staff can create activities" ON public.activities FOR INSERT TO authenticated WITH CHECK (public.is_active_staff());
DROP POLICY IF EXISTS "Authenticated users can view cohorts" ON public.cohorts;
DROP POLICY IF EXISTS "Staff can view cohorts" ON public.cohorts;
CREATE POLICY "Staff can view cohorts" ON public.cohorts FOR SELECT TO authenticated USING (public.is_active_staff());

-- These run with the owner's rights, so they only ever look in `public`. They
-- also kept saying yes for staff whose account had been turned off.
ALTER FUNCTION public.get_user_role() SET search_path = public;
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_active IS NOT FALSE AND role IN ('super_admin'));
$$;
CREATE OR REPLACE FUNCTION public.is_case_worker_or_higher()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_active IS NOT FALSE AND role IN ('super_admin', 'case_worker'));
$$;
CREATE OR REPLACE FUNCTION public.is_sales_or_higher()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_active IS NOT FALSE AND role IN ('super_admin', 'sales_lead'));
$$;
CREATE OR REPLACE FUNCTION public.is_event_coordinator_or_higher()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_active IS NOT FALSE AND role IN ('super_admin', 'event_coordinator'));
$$;

-- An SVG can carry a script, and old Office files can carry macros.
UPDATE storage.buckets SET allowed_mime_types = array_remove(allowed_mime_types, 'image/svg+xml') WHERE id IN ('client-assets', 'network');
UPDATE storage.buckets
SET allowed_mime_types = array_remove(array_remove(array_remove(allowed_mime_types, 'application/msword'), 'application/vnd.ms-excel'), 'application/vnd.ms-powerpoint')
WHERE id IN ('documents', 'network');
