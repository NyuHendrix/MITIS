BEGIN;

ALTER TABLE public.roles
    DROP CONSTRAINT IF EXISTS roles_codigo_check;

ALTER TABLE public.roles
    ADD CONSTRAINT roles_codigo_check
    CHECK (codigo IN ('admin_maestro', 'admin', 'pyme', 'analista', 'vendedor', 'auditor'));

INSERT INTO public.roles (codigo, nombre, descripcion)
VALUES
    ('admin_maestro', 'Administrador maestro', 'Administra roles y acceso global de la plataforma.'),
    ('pyme', 'Cliente PYME', 'Gestiona la cuenta y los datos de su empresa.')
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion;

ALTER TABLE public.profiles
    DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('admin_maestro', 'admin', 'pyme', 'colaborador', 'auditor'));

ALTER TABLE public.organizaciones
    ADD COLUMN IF NOT EXISTS estado_suscripcion text NOT NULL DEFAULT 'active',
    ADD COLUMN IF NOT EXISTS prueba_hasta timestamptz;

ALTER TABLE public.organizaciones
    DROP CONSTRAINT IF EXISTS organizaciones_estado_suscripcion_check;

ALTER TABLE public.organizaciones
    ADD CONSTRAINT organizaciones_estado_suscripcion_check
    CHECK (estado_suscripcion IN ('trial', 'active', 'expired'));

CREATE OR REPLACE FUNCTION mitis_private.has_active_subscription(_organization_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.organizaciones AS o
        WHERE o.id = _organization_id
          AND (
              o.estado_suscripcion = 'active'
              OR (
                  o.estado_suscripcion = 'trial'
                  AND o.prueba_hasta > now()
              )
          )
    );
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

REVOKE ALL ON FUNCTION mitis_private.has_active_subscription(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION mitis_private.has_organization_role(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mitis_private.has_active_subscription(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION mitis_private.has_organization_role(uuid, text[]) TO authenticated;

CREATE OR REPLACE FUNCTION mitis_private.is_organization_member(_organization_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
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

REVOKE ALL ON FUNCTION mitis_private.is_organization_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mitis_private.is_organization_member(uuid) TO authenticated;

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

DROP POLICY IF EXISTS companies_admin_all ON public.companies;
DROP POLICY IF EXISTS companies_admin_master_all ON public.companies;
DROP POLICY IF EXISTS companies_admin_company_all ON public.companies;
CREATE POLICY companies_admin_master_all ON public.companies
    FOR ALL TO authenticated
    USING (public.current_user_role() = 'admin_maestro')
    WITH CHECK (public.current_user_role() = 'admin_maestro');
CREATE POLICY companies_admin_company_all ON public.companies
    FOR ALL TO authenticated
    USING (
        public.current_user_role() = 'admin'
        AND id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(id)
    )
    WITH CHECK (
        public.current_user_role() = 'admin'
        AND id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(id)
    );

DROP POLICY IF EXISTS companies_pyme_select ON public.companies;
CREATE POLICY companies_pyme_select ON public.companies
    FOR SELECT TO authenticated
    USING (
        public.current_user_role() = 'pyme'
        AND id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(id)
    );

DROP POLICY IF EXISTS companies_pyme_update ON public.companies;
CREATE POLICY companies_pyme_update ON public.companies
    FOR UPDATE TO authenticated
    USING (
        public.current_user_role() = 'pyme'
        AND id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(id)
    )
    WITH CHECK (
        public.current_user_role() = 'pyme'
        AND id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(id)
    );

DROP POLICY IF EXISTS companies_colaborador_select ON public.companies;
CREATE POLICY companies_colaborador_select ON public.companies
    FOR SELECT TO authenticated
    USING (
        public.current_user_role() = 'colaborador'
        AND id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(id)
    );

DROP POLICY IF EXISTS profiles_admin_all ON public.profiles;
DROP POLICY IF EXISTS profiles_admin_master_all ON public.profiles;
DROP POLICY IF EXISTS profiles_admin_company_select ON public.profiles;
CREATE POLICY profiles_admin_master_all ON public.profiles
    FOR ALL TO authenticated
    USING (public.current_user_role() = 'admin_maestro')
    WITH CHECK (public.current_user_role() = 'admin_maestro');
CREATE POLICY profiles_admin_company_select ON public.profiles
    FOR SELECT TO authenticated
    USING (
        public.current_user_role() = 'admin'
        AND company_id = public.current_user_company_id()
    );

DROP POLICY IF EXISTS collaborators_admin_all ON public.collaborators;
DROP POLICY IF EXISTS collaborators_admin_master_all ON public.collaborators;
DROP POLICY IF EXISTS collaborators_admin_company_all ON public.collaborators;
CREATE POLICY collaborators_admin_master_all ON public.collaborators
    FOR ALL TO authenticated
    USING (public.current_user_role() = 'admin_maestro')
    WITH CHECK (public.current_user_role() = 'admin_maestro');
CREATE POLICY collaborators_admin_company_all ON public.collaborators
    FOR ALL TO authenticated
    USING (
        public.current_user_role() = 'admin'
        AND company_id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(company_id)
    )
    WITH CHECK (
        public.current_user_role() = 'admin'
        AND company_id = public.current_user_company_id()
        AND role = 'colaborador'
        AND mitis_private.has_active_subscription(company_id)
    );

DROP POLICY IF EXISTS collaborators_pyme_company_all ON public.collaborators;
CREATE POLICY collaborators_pyme_company_all ON public.collaborators
    FOR ALL TO authenticated
    USING (
        public.current_user_role() = 'pyme'
        AND company_id = public.current_user_company_id()
        AND mitis_private.has_active_subscription(company_id)
    )
    WITH CHECK (
        public.current_user_role() = 'pyme'
        AND company_id = public.current_user_company_id()
        AND role = 'colaborador'
        AND mitis_private.has_active_subscription(company_id)
    );

COMMIT;