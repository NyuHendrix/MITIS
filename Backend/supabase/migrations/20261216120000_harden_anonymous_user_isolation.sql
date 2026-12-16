BEGIN;

-- ============================================================================
-- Endurecimiento: separación entre usuarios anónimos de Supabase y usuarios
-- permanentes (OWASP A01 Broken Access Control / A07 Identification failures).
--
-- Supabase permite sesiones anónimas (auth.signInAnonymously). Esos usuarios
-- reciben el rol `authenticated` y un JWT con el claim `"is_anonymous": true`.
-- Sin este control, un usuario anónimo podía:
--   * aprovisionarse una empresa/organización vía el trigger handle_new_user
--     (el metadata del registro anónimo es controlado por el cliente), y
--   * operar sobre las tablas de negocio igual que un miembro permanente.
--
-- Reglas de esta migración:
--   1. mitis_private.is_anonymous_session() detecta el claim is_anonymous.
--   2. handle_new_user ignora a los usuarios anónimos: no crea profile,
--      company, organización ni usuario.
--   3. Los helpers de autorización (is_organization_member,
--      has_organization_role, is_current_user) devuelven false para
--      sesiones anónimas.
--   4. Cada tabla de `public` con RLS recibe una política RESTRICTIVE que
--      niega el acceso a sesiones anónimas, incluso si una política
--      permisiva futura lo permitiera.
-- ============================================================================

CREATE OR REPLACE FUNCTION mitis_private.is_anonymous_session()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_claims jsonb;
    v_claim text;
BEGIN
    BEGIN
        v_claims := auth.jwt();
    EXCEPTION WHEN others THEN
        v_claims := NULL;
    END;

    IF v_claims IS NOT NULL THEN
        RETURN lower(btrim(COALESCE(v_claims ->> 'is_anonymous', 'false'))) IN ('true', 't', '1');
    END IF;

    v_claim := current_setting('request.jwt.claim.is_anonymous', true);
    RETURN lower(btrim(COALESCE(v_claim, ''))) IN ('true', 't', '1');
END;
$$;

REVOKE ALL ON FUNCTION mitis_private.is_anonymous_session() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mitis_private.is_anonymous_session() TO authenticated;

-- ----------------------------------------------------------------------------
-- Helpers de autorización: una sesión anónima nunca es miembro ni usuario.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION mitis_private.is_current_user(_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF mitis_private.is_anonymous_session() THEN
        RETURN false;
    END IF;

    RETURN EXISTS (
        SELECT 1
        FROM public.usuarios AS u
        WHERE u.id = _user_id
          AND u.auth_user_id = (SELECT auth.uid())
          AND u.activo
    );
END;
$$;

CREATE OR REPLACE FUNCTION mitis_private.is_organization_member(_organization_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF mitis_private.is_anonymous_session() THEN
        RETURN false;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.usuarios AS u
        JOIN public.roles AS r ON r.id_rol = u.id_rol
        WHERE u.auth_user_id = (SELECT auth.uid())
          AND u.activo
          AND r.codigo = 'admin_maestro'
    ) THEN
        RETURN true;
    END IF;

    RETURN EXISTS (
        SELECT 1
        FROM public.usuarios AS u
        WHERE u.organizacion_id = _organization_id
          AND u.auth_user_id = (SELECT auth.uid())
          AND u.activo
          AND mitis_private.has_active_subscription(_organization_id)
    );
END;
$$;

CREATE OR REPLACE FUNCTION mitis_private.has_organization_role(
    _organization_id uuid,
    _role_codes text[]
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF mitis_private.is_anonymous_session() THEN
        RETURN false;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.usuarios AS u
        JOIN public.roles AS r ON r.id_rol = u.id_rol
        WHERE u.auth_user_id = (SELECT auth.uid())
          AND u.activo
          AND r.codigo = 'admin_maestro'
    ) THEN
        RETURN true;
    END IF;

    RETURN EXISTS (
        SELECT 1
        FROM public.usuarios AS u
        JOIN public.roles AS r ON r.id_rol = u.id_rol
        WHERE u.organizacion_id = _organization_id
          AND u.auth_user_id = (SELECT auth.uid())
          AND u.activo
          AND r.codigo = ANY (_role_codes)
          AND mitis_private.has_active_subscription(_organization_id)
    );
END;
$$;

-- ----------------------------------------------------------------------------
-- Alta de usuarios: los usuarios anónimos no se aprovisionan en MITIS.
-- ----------------------------------------------------------------------------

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
    v_is_anonymous boolean;
BEGIN
    -- `is_anonymous` es una columna de auth.users; to_jsonb evita fallar si la
    -- versión de GoTrue no la expone. Se revisan también los metadata porque
    -- un registro anónimo puede declararlo.
    v_is_anonymous := lower(btrim(COALESCE(to_jsonb(NEW) ->> 'is_anonymous', 'false'))) IN ('true', 't', '1')
        OR lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'is_anonymous', 'false'))) IN ('true', 't', '1')
        OR lower(btrim(COALESCE(NEW.raw_app_meta_data ->> 'is_anonymous', 'false'))) IN ('true', 't', '1');

    IF v_is_anonymous THEN
        RAISE LOG 'handle_new_user: usuario anónimo % sin aprovisionamiento MITIS', NEW.id;
        RETURN NEW;
    END IF;

    v_app_role := lower(btrim(COALESCE(NEW.raw_app_meta_data ->> 'role', NEW.raw_app_meta_data ->> 'rol', '')));
    v_requested_role := lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'role', NEW.raw_user_meta_data ->> 'rol', '')));
    v_full_name := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'fullName', '')), '');

    IF v_app_role IN ('admin_maestro', 'admin', 'pyme', 'colaborador', 'auditor') THEN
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

        INSERT INTO public.organizaciones (
            id, nombre, estado_suscripcion, prueba_hasta
        )
        VALUES (
            v_company_id, v_company_name, 'trial', now() + interval '7 days'
        )
        ON CONFLICT (id) DO UPDATE
        SET nombre = EXCLUDED.nombre,
            actualizado_en = now();
    ELSIF v_role IN ('admin', 'colaborador', 'auditor') THEN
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

    IF v_role = 'admin_maestro' THEN
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'admin_maestro');
    ELSIF v_role = 'admin' THEN
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'admin');
    ELSIF v_role = 'pyme' THEN
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'pyme');
    ELSIF v_role = 'auditor' THEN
        v_org_role_id := (SELECT id_rol FROM public.roles WHERE codigo = 'auditor');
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

-- ----------------------------------------------------------------------------
-- Defensa en profundidad: toda tabla de `public` con RLS niega las sesiones
-- anónimas mediante una política RESTRICTIVE (se combinan con AND respecto a
-- las políticas permisivas existentes).
-- El rol `anon` no necesita política: las migraciones revocan sus privilegios
-- sobre las tablas de negocio y estas políticas sólo aplican a `authenticated`.
-- Si alguna tabla de negocio quedara sin RLS, la política no puede crearse y se
-- emite un WARNING para exponer el hueco en la salida de la migración.
-- ----------------------------------------------------------------------------

DO $$
DECLARE
    target record;
    tables_without_rls text[] := ARRAY[]::text[];
BEGIN
    FOR target IN
        SELECT c.relname AS table_name, c.relrowsecurity
        FROM pg_class AS c
        JOIN pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p')
          AND NOT c.relispartition
          -- Excluir tablas propiedad de extensiones (p. ej. spatial_ref_sys de PostGIS).
          AND NOT EXISTS (
              SELECT 1
              FROM pg_depend AS d
              WHERE d.objid = c.oid AND d.deptype = 'e'
          )
    LOOP
        IF target.relrowsecurity THEN
            EXECUTE format('DROP POLICY IF EXISTS deny_anonymous_sessions ON public.%I', target.table_name);
            EXECUTE format(
                'CREATE POLICY deny_anonymous_sessions ON public.%I '
                'AS RESTRICTIVE FOR ALL TO authenticated '
                'USING (NOT mitis_private.is_anonymous_session()) '
                'WITH CHECK (NOT mitis_private.is_anonymous_session())',
                target.table_name
            );
        ELSE
            tables_without_rls := array_append(tables_without_rls, target.table_name);
        END IF;
    END LOOP;

    IF array_length(tables_without_rls, 1) IS NOT NULL THEN
        RAISE WARNING 'Tablas de public sin RLS (no protegidas por deny_anonymous_sessions): %',
            array_to_string(tables_without_rls, ', ');
    END IF;
END;
$$;

COMMIT;
