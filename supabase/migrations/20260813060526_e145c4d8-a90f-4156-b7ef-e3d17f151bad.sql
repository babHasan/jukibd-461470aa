
-- Ensure super_admin has full access to all sensitive tables
-- We already have a has_role function, but let's make sure it's robust

-- Update JOBS policy to include super_admin explicitly if needed (though has_role(admin) usually covers it)
DROP POLICY IF EXISTS "Staff can read jobs" ON public.jobs;
CREATE POLICY "Staff can read jobs" ON public.jobs
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role)
    OR created_by = auth.uid()
    OR public.has_module_permission(auth.uid(), 'Job List')
  );

-- Update CLIENTS policy
DROP POLICY IF EXISTS "Authenticated users can select clients" ON public.clients;
CREATE POLICY "Staff can read clients" ON public.clients
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role)
    OR public.has_module_permission(auth.uid(), 'Client Data')
  );

-- Update USER_ROLES and USER_PERMISSIONS to ensure admins can manage them
-- Usually these should be restricted to super_admin or admin
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Super admins can manage roles" ON public.user_roles;
CREATE POLICY "Super admins and admins can manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Super admins can manage permissions" ON public.user_permissions;
CREATE POLICY "Super admins and admins can manage permissions" ON public.user_permissions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

-- Grant permissions to authenticated users for these lookup tables
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.user_permissions TO authenticated;
