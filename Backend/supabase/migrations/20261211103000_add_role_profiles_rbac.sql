BEGIN;

ALTER TABLE public.roles
    DROP CONSTRAINT IF EXISTS roles_codigo_check;

ALTER TABLE public.roles
    ADD CONSTRAINT roles_codigo_check
    CHECK (codigo IN ('admin', 'pyme', 'analista', 'vendedor', 'auditor'));

INSERT INTO public.roles (codigo, nombre, descripcion)
VALUES
    ('pyme', 'PYME', 'Gestiona su propia empresa y colaboradores.')
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion;

CREATE TABLE IF NOT EXISTS public.companies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (btrim(name) <> ''),
    owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name text,
    email text,
    company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
    role text NOT NULL DEFAULT 'colaborador'
        CHECK (role IN ('admin', 'pyme', 'colaborador')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collaborators (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    full_name text,
    email text NOT NULL,
    role text NOT NULL DEFAULT 'colaborador'
        CHECK (role IN ('colaborador')),
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.companies
    ADD COLUMN IF NOT EXISTS name text,
    ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS full_name text,
    ADD COLUMN IF NOT EXISTS email text,
    ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS role text,
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION mitis_private.current_profile_role(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT p.role
    FROM public.profiles AS p
    WHERE p.id = p_user_id;
$$;

REVOKE ALL ON FUNCTION mitis_private.current_profile_role(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT mitis_private.current_profile_role(auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT p.company_id
    FROM public.profiles AS p
    WHERE p.id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_user_company_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_company_id() TO authenticated;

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
        ON CONFLICT (auth_user_id) DO UPDATE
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION mitis_private.handle_new_user();

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaborators ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    target_table text;
    policy record;
BEGIN
    FOREACH target_table IN ARRAY ARRAY['companies', 'profiles', 'collaborators'] LOOP
        FOR policy IN
            SELECT p.policyname
            FROM pg_policies AS p
            WHERE p.schemaname = 'public' AND p.tablename = target_table
        LOOP
            EXECUTE format('DROP POLICY %I ON public.%I', policy.policyname, target_table);
        END LOOP;
    END LOOP;
END;
$$;

CREATE POLICY companies_admin_all ON public.companies
    FOR ALL TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY companies_pyme_select ON public.companies
    FOR SELECT TO authenticated
    USING (
        public.current_user_role() = 'pyme'
        AND id = public.current_user_company_id()
    );

CREATE POLICY companies_pyme_update ON public.companies
    FOR UPDATE TO authenticated
    USING (
        public.current_user_role() = 'pyme'
        AND id = public.current_user_company_id()
    )
    WITH CHECK (
        public.current_user_role() = 'pyme'
        AND id = public.current_user_company_id()
    );

CREATE POLICY companies_colaborador_select ON public.companies
    FOR SELECT TO authenticated
    USING (
        public.current_user_role() = 'colaborador'
        AND id = public.current_user_company_id()
    );

CREATE POLICY profiles_admin_all ON public.profiles
    FOR ALL TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY profiles_own_select ON public.profiles
    FOR SELECT TO authenticated
    USING (
        id = auth.uid()
        OR (
            public.current_user_role() = 'pyme'
            AND company_id = public.current_user_company_id()
        )
    );

CREATE POLICY profiles_own_insert ON public.profiles
    FOR INSERT TO authenticated
    WITH CHECK (
        id = auth.uid()
        AND role IN ('pyme', 'colaborador')
        AND company_id IS NOT DISTINCT FROM public.current_user_company_id()
    );

CREATE POLICY profiles_own_update ON public.profiles
    FOR UPDATE TO authenticated
    USING (
        id = auth.uid()
        OR (
            public.current_user_role() = 'pyme'
            AND company_id = public.current_user_company_id()
        )
    )
    WITH CHECK (
        (
            id = auth.uid()
            AND role = public.current_user_role()
            AND company_id IS NOT DISTINCT FROM public.current_user_company_id()
        )
        OR (
            public.current_user_role() = 'pyme'
            AND company_id = public.current_user_company_id()
            AND role = 'colaborador'
        )
    );

CREATE POLICY collaborators_admin_all ON public.collaborators
    FOR ALL TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY collaborators_pyme_company_all ON public.collaborators
    FOR ALL TO authenticated
    USING (
        public.current_user_role() = 'pyme'
        AND company_id = public.current_user_company_id()
    )
    WITH CHECK (
        public.current_user_role() = 'pyme'
        AND company_id = public.current_user_company_id()
        AND role = 'colaborador'
    );

CREATE POLICY collaborators_own_select ON public.collaborators
    FOR SELECT TO authenticated
    USING (
        public.current_user_role() = 'colaborador'
        AND profile_id = auth.uid()
    );

REVOKE ALL ON TABLE public.companies FROM anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.collaborators FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collaborators TO authenticated;

COMMIT;
