ALTER POLICY "Authenticated can read boards" ON public.boards
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR (
    (select public.has_role((select auth.uid()), 'user'))
    AND (
      (select public.has_module_permission((select auth.uid()), 'Machine Data'))
      OR (select public.has_module_permission((select auth.uid()), 'Add Job'))
      OR (select public.has_module_permission((select auth.uid()), 'Job List'))
      OR (select public.has_module_permission((select auth.uid()), 'Backup Database'))
    )
  )
);

ALTER POLICY "Authenticated can read income_categories" ON public.income_categories
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR (
    (select public.has_role((select auth.uid()), 'user'))
    AND (
      (select public.has_module_permission((select auth.uid()), 'Expense / Income'))
      OR (select public.has_module_permission((select auth.uid()), 'Reports'))
      OR (select public.has_module_permission((select auth.uid()), 'Cashbook'))
      OR (select public.has_module_permission((select auth.uid()), 'Tally Export'))
      OR (select public.has_module_permission((select auth.uid()), 'Backup Database'))
    )
  )
);

ALTER POLICY "Authenticated can read chart_of_accounts" ON public.chart_of_accounts
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR (
    (select public.has_role((select auth.uid()), 'user'))
    AND (
      (select public.has_module_permission((select auth.uid()), 'Accounts'))
      OR (select public.has_module_permission((select auth.uid()), 'Reports'))
      OR (select public.has_module_permission((select auth.uid()), 'Cashbook'))
      OR (select public.has_module_permission((select auth.uid()), 'Tally Export'))
      OR (select public.has_module_permission((select auth.uid()), 'Backup Database'))
    )
  )
);