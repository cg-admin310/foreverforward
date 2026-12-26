-- ============================================================================
-- 036: Close access that any signed-in account had
--   Signing in used to mean you were staff or someone we invited. Now parents
--   sign up on their own, so "signed in" can't be enough to reach private files.
--   - documents: only staff
--   - stored files (documents, participant files, client assets, event images):
--     nobody writes to them directly. The app does it on the server
--   - members: nobody rewrites their own row directly (their email, birth date
--     or participant record). The app does it on the server, after its checks
--   - event check-ins, tables, feedback and numbers, and donor records, on any
--     project where row security was left off: only staff
-- Needs nothing from 032 to 035, so it can go in first. Re-runnable.
-- ============================================================================

CREATE OR REPLACE FUNCTION is_active_staff()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_active IS NOT FALSE);
$$;
REVOKE ALL ON FUNCTION is_active_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_active_staff() TO authenticated;

DROP POLICY IF EXISTS "Authenticated users can view documents" ON documents;
DROP POLICY IF EXISTS "Authenticated users can create documents" ON documents;
DROP POLICY IF EXISTS "Authenticated users can update documents" ON documents;
DROP POLICY IF EXISTS "Authenticated users can delete documents" ON documents;
DROP POLICY IF EXISTS "Staff manage documents" ON documents;
CREATE POLICY "Staff manage documents" ON documents FOR ALL TO authenticated
  USING (is_active_staff()) WITH CHECK (is_active_staff());

DO $$
DECLARE p TEXT;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'Authenticated users can %' LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "Members update own profile" ON members;
DROP POLICY IF EXISTS "Members insert own profile" ON members;

-- Only touches tables that exist and were left open.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['donor_profiles', 'donor_communications', 'impact_metrics', 'donation_allocations', 'event_checkin_log', 'event_analytics', 'event_tables', 'event_feedback'] LOOP
    IF EXISTS (SELECT 1 FROM pg_class WHERE oid = to_regclass('public.' || t) AND NOT relrowsecurity) THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('DROP POLICY IF EXISTS "Staff manage %s" ON %I', t, t);
      EXECUTE format('CREATE POLICY "Staff manage %s" ON %I FOR ALL TO authenticated USING (is_active_staff()) WITH CHECK (is_active_staff())', t, t);
    END IF;
  END LOOP;
END $$;
