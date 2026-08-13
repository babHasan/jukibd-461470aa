
-- Drop existing policies on sms_logs
DROP POLICY IF EXISTS "Admins can read sms_logs" ON public.sms_logs;
DROP POLICY IF EXISTS "Service can insert sms_logs" ON public.sms_logs;

-- Create comprehensive policies for sms_logs
CREATE POLICY "Users can read sms_logs"
ON public.sms_logs
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'super_admin') OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_module_permission(auth.uid(), 'SMS settings')
);

CREATE POLICY "Users can insert sms_logs"
ON public.sms_logs
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'super_admin') OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_module_permission(auth.uid(), 'SMS settings')
);

-- Ensure grants are correct
GRANT SELECT, INSERT ON public.sms_logs TO authenticated;
GRANT ALL ON public.sms_logs TO service_role;
