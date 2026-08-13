-- Grant read access to all authenticated users for the branches table
GRANT SELECT ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;

-- Replace the restrictive read policy with a public read policy for authenticated users
DROP POLICY IF EXISTS "Admins can read branches" ON public.branches;
CREATE POLICY "Allow authenticated users to read branches" ON public.branches 
FOR SELECT TO authenticated 
USING (true);

-- Ensure super_admin can still do everything
DROP POLICY IF EXISTS "Admins can manage branches" ON public.branches;
CREATE POLICY "Super admins and admins can manage branches" ON public.branches
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
