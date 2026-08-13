
-- Drop existing policies on sms_config
DROP POLICY IF EXISTS "Admins can manage sms_config" ON public.sms_config;

-- Create comprehensive policies for sms_config
CREATE POLICY "Users can manage sms_config"
ON public.sms_config
FOR ALL
TO authenticated
USING (
  public.has_role(auth.uid(), 'super_admin') OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_module_permission(auth.uid(), 'SMS settings')
)
WITH CHECK (
  public.has_role(auth.uid(), 'super_admin') OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_module_permission(auth.uid(), 'SMS settings')
);

-- Ensure grants are correct
GRANT ALL ON public.sms_config TO authenticated;
GRANT ALL ON public.sms_config TO service_role;
