DROP POLICY IF EXISTS "Authenticated can read invoice_column_settings" ON public.invoice_column_settings;
CREATE POLICY "Staff can read invoice_column_settings" ON public.invoice_column_settings FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));