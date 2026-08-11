-- Add 'Job Delete' permission to RLS for jobs table

-- Drop existing delete policy if it exists to replace it
DROP POLICY IF EXISTS "Admins can manage jobs" ON public.jobs;

-- Create a comprehensive management policy for admins
CREATE POLICY "Admins can manage jobs" 
ON public.jobs 
FOR ALL
TO authenticated 
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create a specific delete policy for users with 'Job Delete' permission
CREATE POLICY "Users with Job Delete permission can delete jobs" 
ON public.jobs 
FOR DELETE 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.user_permissions 
    WHERE user_id = auth.uid() AND module = 'Job Delete'
  )
);

-- Ensure authenticated can select jobs (already should have a policy, but ensuring access)
-- Note: There is likely already a broad SELECT policy, but we add this for safety if missing
-- CREATE POLICY "Authenticated users can select jobs" ON public.jobs FOR SELECT TO authenticated USING (true);

GRANT ALL ON public.jobs TO authenticated;
GRANT ALL ON public.jobs TO service_role;
