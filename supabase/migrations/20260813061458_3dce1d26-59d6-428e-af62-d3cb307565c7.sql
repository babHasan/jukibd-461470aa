
-- Drop existing policies on sms_templates
DROP POLICY IF EXISTS "Admins can modify templates" ON public.sms_templates;
DROP POLICY IF EXISTS "Admins read templates" ON public.sms_templates;

-- Create comprehensive policies for sms_templates
CREATE POLICY "Users can read sms_templates"
ON public.sms_templates
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'super_admin') OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_module_permission(auth.uid(), 'SMS settings')
);

CREATE POLICY "Users can update sms_templates"
ON public.sms_templates
FOR UPDATE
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
GRANT SELECT, UPDATE ON public.sms_templates TO authenticated;
GRANT ALL ON public.sms_templates TO service_role;
