CREATE OR REPLACE FUNCTION mitis_private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_organization_id uuid;
    v_role_code text;
    v_role_id smallint;
BEGIN
    IF NEW.raw_app_meta_data ->> 'provider' = 'google'
        OR COALESCE(NEW.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'google'
    THEN
        RETURN NEW;
    END IF;

    IF NEW.email IS NULL OR btrim(NEW.email) = '' THEN
        RAISE EXCEPTION 'Supabase Auth user must have an email address.';
    END IF;

    IF NEW.encrypted_password IS NULL OR NEW.encrypted_password = '' THEN
        RAISE EXCEPTION 'Supabase Auth user must have a password hash to use MITIS login.';
    END IF;

    v_organization_id := NULLIF(NEW.raw_app_meta_data ->> 'organizacion_id', '')::uuid;
    IF v_organization_id IS NULL THEN
        RAISE EXCEPTION 'Supabase Auth user is missing trusted organizacion_id metadata.';
    END IF;

    v_role_code := COALESCE(
        NULLIF(lower(btrim(NEW.raw_app_meta_data ->> 'rol')), ''),
        'vendedor'
    );
    SELECT r.id_rol
    INTO v_role_id
    FROM public.roles AS r
    WHERE r.codigo = v_role_code;

    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Supabase Auth user has an unknown trusted role code.';
    END IF;

    INSERT INTO public.usuarios (
        organizacion_id, id_rol, auth_user_id, email, password_hash
    )
    VALUES (
        v_organization_id, v_role_id, NEW.id, NEW.email, NEW.encrypted_password
    );

    RETURN NEW;
END;
$$;