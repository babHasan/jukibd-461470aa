GRANT SELECT ON public.clients TO authenticated;

-- Ensure has_role function handles super_admin correctly
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = _role OR role = 'super_admin')
  )
$$;

-- Add a more permissive policy for viewing clients if needed
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read clients' AND tablename = 'clients'
    ) THEN
        CREATE POLICY "Allow authenticated users to read clients"
        ON public.clients
        FOR SELECT
        TO authenticated
        USING (true);
    END IF;
END
$$;