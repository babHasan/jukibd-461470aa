ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS estimated_cost NUMERIC DEFAULT 0;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT ALL ON public.jobs TO service_role;