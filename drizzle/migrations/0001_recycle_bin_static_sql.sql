CREATE OR REPLACE FUNCTION public.restore_deleted_row(_table text, _id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  CASE _table
    WHEN 'jobs' THEN UPDATE public.jobs SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'clients' THEN UPDATE public.clients SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'expenses' THEN UPDATE public.expenses SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'incomes' THEN UPDATE public.incomes SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'inventory' THEN UPDATE public.inventory SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'warranties' THEN UPDATE public.warranties SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'brands' THEN UPDATE public.brands SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'models' THEN UPDATE public.models SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'boards' THEN UPDATE public.boards SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'chart_of_accounts' THEN UPDATE public.chart_of_accounts SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'branches' THEN UPDATE public.branches SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'expense_categories' THEN UPDATE public.expense_categories SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    WHEN 'income_categories' THEN UPDATE public.income_categories SET deleted_at=NULL, deleted_by=NULL WHERE id=_id;
    ELSE RAISE EXCEPTION 'Invalid table';
  END CASE;
END $$;

CREATE OR REPLACE FUNCTION public.purge_deleted_row(_table text, _id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  PERFORM set_config('app.force_purge', 'true', true);
  CASE _table
    WHEN 'jobs' THEN DELETE FROM public.jobs WHERE id=_id;
    WHEN 'clients' THEN DELETE FROM public.clients WHERE id=_id;
    WHEN 'expenses' THEN DELETE FROM public.expenses WHERE id=_id;
    WHEN 'incomes' THEN DELETE FROM public.incomes WHERE id=_id;
    WHEN 'inventory' THEN DELETE FROM public.inventory WHERE id=_id;
    WHEN 'warranties' THEN DELETE FROM public.warranties WHERE id=_id;
    WHEN 'brands' THEN DELETE FROM public.brands WHERE id=_id;
    WHEN 'models' THEN DELETE FROM public.models WHERE id=_id;
    WHEN 'boards' THEN DELETE FROM public.boards WHERE id=_id;
    WHEN 'chart_of_accounts' THEN DELETE FROM public.chart_of_accounts WHERE id=_id;
    WHEN 'branches' THEN DELETE FROM public.branches WHERE id=_id;
    WHEN 'expense_categories' THEN DELETE FROM public.expense_categories WHERE id=_id;
    WHEN 'income_categories' THEN DELETE FROM public.income_categories WHERE id=_id;
    ELSE RAISE EXCEPTION 'Invalid table';
  END CASE;
  PERFORM set_config('app.force_purge', 'false', true);
END $$;

CREATE OR REPLACE FUNCTION public.list_deleted_rows()
RETURNS TABLE(table_name text, row_id uuid, label text, deleted_at timestamptz, deleted_by uuid, deleted_by_name text, data jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  WITH d AS (
    SELECT 'jobs'::text tn, t.id, COALESCE('JOB-'||t.job_number, t.id::text) lb, t.deleted_at da, t.deleted_by db, to_jsonb(t) js FROM public.jobs t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'clients', t.id, COALESCE(NULLIF(t.company_name,''), NULLIF(t.client_name,''), t.contact_number, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.clients t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'expenses', t.id, COALESCE(t.service_provider, t.remarks, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.expenses t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'incomes', t.id, COALESCE(t.category_name, t.remarks, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.incomes t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'inventory', t.id, COALESCE(t.part_name, t.part_number, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.inventory t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'warranties', t.id, COALESCE(t.job_number, t.customer_name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.warranties t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'brands', t.id, COALESCE(t.name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.brands t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'models', t.id, COALESCE(t.name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.models t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'boards', t.id, COALESCE(t.name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.boards t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'chart_of_accounts', t.id, COALESCE(t.account_name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.chart_of_accounts t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'branches', t.id, COALESCE(t.name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.branches t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'expense_categories', t.id, COALESCE(t.name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.expense_categories t WHERE t.deleted_at IS NOT NULL
    UNION ALL SELECT 'income_categories', t.id, COALESCE(t.name, t.id::text), t.deleted_at, t.deleted_by, to_jsonb(t) FROM public.income_categories t WHERE t.deleted_at IS NOT NULL
  )
  SELECT d.tn, d.id, d.lb, d.da, d.db, (SELECT p.name FROM public.profiles p WHERE p.id = d.db), d.js FROM d;
END $$;

REVOKE EXECUTE ON FUNCTION public.restore_deleted_row(text,uuid), public.purge_deleted_row(text,uuid), public.list_deleted_rows() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restore_deleted_row(text,uuid), public.purge_deleted_row(text,uuid), public.list_deleted_rows() TO authenticated, service_role;