BEGIN;

DO $$
DECLARE
    v_user_id uuid;
    v_auth_user_id uuid;
    v_role_id smallint;
BEGIN
    SELECT id_rol
    INTO STRICT v_role_id
    FROM public.roles
    WHERE codigo = 'admin_maestro';

    SELECT id, auth_user_id
    INTO STRICT v_user_id, v_auth_user_id
    FROM public.usuarios
    WHERE lower(email) = lower('moisesurbg98@gmail.com')
      AND activo = true
    FOR UPDATE;

    UPDATE public.usuarios
    SET id_rol = v_role_id,
        actualizado_en = now()
    WHERE id = v_user_id;

    UPDATE public.sesiones_activas
    SET rol = 'admin_maestro'
    WHERE usuario_id = v_user_id
      AND activa = true;

    IF v_auth_user_id IS NOT NULL THEN
        INSERT INTO public.profiles (id, email, role)
        SELECT v_auth_user_id, u.email, 'admin_maestro'
        FROM public.usuarios AS u
        WHERE u.id = v_user_id
        ON CONFLICT (id) DO UPDATE
        SET role = EXCLUDED.role;
    END IF;
END;
$$;

COMMIT;