CREATE OR REPLACE FUNCTION public.soft_delete_trigger()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  force text;
  uid uuid;
BEGIN
  force := current_setting('app.force_purge', true);
  IF force = 'true' THEN
    RETURN OLD;
  END IF;

  BEGIN
    uid := auth.uid();
  EXCEPTION WHEN OTHERS THEN
    uid := NULL;
  END;

  EXECUTE format('UPDATE public.%I SET deleted_at = now(), deleted_by = $1 WHERE id = $2 AND deleted_at IS NULL', TG_TABLE_NAME)
    USING uid, OLD.id;
  RETURN NULL; -- cancel actual DELETE
END $function$;

REVOKE EXECUTE ON FUNCTION public.soft_delete_trigger() FROM anon, public;