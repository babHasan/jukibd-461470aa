DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '595046d6-880d-4c99-bc7d-809574ddc8da' AND role = 'admin') THEN
        UPDATE public.user_roles 
        SET role = 'super_admin' 
        WHERE user_id = '595046d6-880d-4c99-bc7d-809574ddc8da' 
        AND role = 'admin';
    ELSE
        INSERT INTO public.user_roles (user_id, role)
        VALUES ('595046d6-880d-4c99-bc7d-809574ddc8da', 'super_admin')
        ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
END $$;