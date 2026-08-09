CREATE TABLE public.sms_recharges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  recharge_date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric NOT NULL DEFAULT 0,
  sms_count integer NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT '',
  reference_no text NOT NULL DEFAULT '',
  remarks text NOT NULL DEFAULT '',
  created_by uuid,
  created_by_name text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.sms_recharges TO authenticated;
GRANT ALL ON public.sms_recharges TO service_role;

ALTER TABLE public.sms_recharges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sms_recharges_select" ON public.sms_recharges
FOR SELECT TO authenticated
USING (
  public.has_module_permission(auth.uid(), 'sms')
  OR public.has_role(auth.uid(), 'admin')
  OR public.is_super_admin(auth.uid())
);

CREATE POLICY "sms_recharges_insert" ON public.sms_recharges
FOR INSERT TO authenticated
WITH CHECK (
  public.has_module_permission(auth.uid(), 'sms')
  OR public.has_role(auth.uid(), 'admin')
  OR public.is_super_admin(auth.uid())
);

CREATE POLICY "sms_recharges_update" ON public.sms_recharges
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.is_super_admin(auth.uid()));

CREATE POLICY "sms_recharges_delete" ON public.sms_recharges
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.is_super_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_sms_recharges_updated_at
BEFORE UPDATE ON public.sms_recharges
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();