GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_module_permission(uuid, text) TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.user_permissions TO authenticated;
GRANT SELECT ON public.sms_config TO authenticated;
GRANT SELECT ON public.sms_recharges TO authenticated;

-- Ensure RLS doesn't block reading sms_config for authenticated users
ALTER TABLE public.sms_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can read sms_config" ON public.sms_config;
CREATE POLICY "Authenticated users can read sms_config" ON public.sms_config
FOR SELECT TO authenticated USING (true);
