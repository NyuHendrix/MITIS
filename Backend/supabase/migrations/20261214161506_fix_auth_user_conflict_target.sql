BEGIN;

CREATE OR REPLACE FUNCTION mitis_private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_app_role text;
    v_requested_role text;
    v_role text;
    v_company_id uuid;
    v_company_name text;
    v_full_name text;
    v_org_role_id smallint;
BEGIN
    v_app_role := lower(btrim(COALESCE(NEW.raw_app_meta_data ->> 'role', NEW.raw_app_meta_data ->> 'rol', '')));
    v_requested_role := lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'role', NEW.raw_user_meta_data ->> 'rol', '')));
    v_full_name := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'fullName', '')), '');

    IF v_app_role IN ('admin', 'pyme', 'colaborador') THEN
        v_role := v_app_role;
    ELSE
        v_role := CASE WHEN v_requested_role IN ('pyme', 'colaborador') THEN v_requested_role ELSE 'colaborador' END;
    END IF;

    IF v_role = 'pyme' THEN
        v_company_name := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'company_name', NEW.raw_user_meta_data ->> 'organization', '')), '');
        IF v_company_name IS NULL THEN
            v_company_name := split_part(COALESCE(NEW.email, 'Empresa'), '@', 1);
        END IF;

        v_company_id := gen_random_uuid();
        INSERT INTO public.companies (id, name, owner_id)
        VALUES (v_company_id, v_company_name, NEW.id);

        INSERT INTO public.organizaciones (id, nombre)
        VALUES (v_company_id, v_company_name)
        ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, actualizado_en = now();
    ELSIF v_role = 'colaborador' THEN
        v_company_id := NULLIF(NEW.raw_app_meta_data ->> 'company_id', '')::uuid;
    ELSE
        v_company_id := NULL;
    END IF;

    INSERT INTO public.profiles (id, full_name, email, company_id, role)
    VALUES (NEW.id, v_full_name, NEW.email, v_company_id, v_role)
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = EXCLUDED.email,
        company_id = EXCLUDED.company_id,
        role = EXCLUDED.role;

    IF v_role = 'admin' THEN
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'admin');
    ELSIF v_role = 'pyme' THEN
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'pyme');
    ELSE
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'analista');
    END IF;

    IF v_company_id IS NOT NULL THEN
        INSERT INTO public.usuarios (organizacion_id, id_rol, auth_user_id, email, password_hash)
        VALUES (v_company_id, v_org_role_id, NEW.id, NEW.email, NEW.encrypted_password)
        ON CONFLICT (auth_user_id) WHERE auth_user_id IS NOT NULL DO UPDATE
        SET organizacion_id = EXCLUDED.organizacion_id,
            id_rol = EXCLUDED.id_rol,
            email = EXCLUDED.email,
            password_hash = EXCLUDED.password_hash,
            activo = true,
            actualizado_en = now();
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION mitis_private.handle_new_user() FROM PUBLIC, anon, authenticated;

COMMIT;