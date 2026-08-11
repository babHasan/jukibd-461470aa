DROP POLICY IF EXISTS "Authenticated can insert own jobs" ON public.jobs;
CREATE POLICY "Authenticated can insert own jobs"
ON public.jobs FOR INSERT TO authenticated
WITH CHECK (created_by IS NULL OR created_by = auth.uid());