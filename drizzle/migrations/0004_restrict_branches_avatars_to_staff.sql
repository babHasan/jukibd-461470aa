ALTER POLICY "Allow authenticated users to read branches" ON public.branches
USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'user')));

ALTER POLICY "Authenticated read avatars" ON storage.objects
USING (bucket_id = 'avatars' AND (
  (storage.foldername(name))[1] = (select auth.uid())::text
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR (select public.has_role((select auth.uid()), 'user'))
));