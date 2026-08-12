GRANT EXECUTE ON FUNCTION public.list_deleted_rows() TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_deleted_row(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_deleted_row(text, uuid) TO authenticated;