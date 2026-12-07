CREATE OR REPLACE FUNCTION public.can_submit_feedback(_job_id uuid, _job_number text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = _job_id AND j.job_number = _job_number AND j.deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM public.customer_feedback f WHERE f.job_id = _job_id)
$$;
REVOKE EXECUTE ON FUNCTION public.can_submit_feedback(uuid, text) FROM public;
GRANT EXECUTE ON FUNCTION public.can_submit_feedback(uuid, text) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can insert feedback" ON public.customer_feedback;
CREATE POLICY "Customers can submit feedback for their job" ON public.customer_feedback
FOR INSERT TO anon, authenticated
WITH CHECK (
  job_id IS NOT NULL
  AND rating BETWEEN 1 AND 5
  AND char_length(coalesce(feedback_text, '')) <= 2000
  AND char_length(coalesce(customer_name, '')) <= 200
  AND public.can_submit_feedback(job_id, job_number)
);

DROP POLICY IF EXISTS "Authenticated can read feedback" ON public.customer_feedback;
CREATE POLICY "Staff can read feedback" ON public.customer_feedback
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));