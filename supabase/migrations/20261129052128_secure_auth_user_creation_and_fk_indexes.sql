BEGIN;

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

REVOKE ALL ON FUNCTION mitis_private.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION mitis_private.handle_new_user();

DO $$
BEGIN
    IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated';
    END IF;
END;
$$;

DROP INDEX IF EXISTS public.usuarios_organizacion_id_idx;
DROP INDEX IF EXISTS public.productos_organizacion_id_idx;
DROP INDEX IF EXISTS public.ventas_org_fecha_idx;
DROP INDEX IF EXISTS public.auditoria_org_fecha_idx;

CREATE INDEX IF NOT EXISTS usuarios_id_rol_idx
    ON public.usuarios (id_rol);
CREATE INDEX IF NOT EXISTS auditoria_usuario_organizacion_idx
    ON public.auditoria (usuario_id, organizacion_id);
CREATE INDEX IF NOT EXISTS bitacora_agente_id_agente_idx
    ON public.bitacora_agente (id_agente);
CREATE INDEX IF NOT EXISTS bitacora_agente_usuario_organizacion_idx
    ON public.bitacora_agente (usuario_id, organizacion_id);
CREATE INDEX IF NOT EXISTS consentimientos_usuario_organizacion_idx
    ON public.consentimientos (usuario_id, organizacion_id);
CREATE INDEX IF NOT EXISTS solicitudes_eliminacion_usuario_organizacion_idx
    ON public.solicitudes_eliminacion (usuario_id, organizacion_id);
CREATE INDEX IF NOT EXISTS solicitudes_eliminacion_resuelta_por_organizacion_idx
    ON public.solicitudes_eliminacion (resuelta_por, organizacion_id);
CREATE INDEX IF NOT EXISTS reportes_generados_usuario_organizacion_idx
    ON public.reportes_generados (usuario_id, organizacion_id);
CREATE INDEX IF NOT EXISTS ventas_canal_id_idx
    ON public.ventas (canal_id);
CREATE INDEX IF NOT EXISTS ventas_carga_organizacion_idx
    ON public.ventas (carga_id, organizacion_id);
CREATE INDEX IF NOT EXISTS ventas_producto_organizacion_idx
    ON public.ventas (producto_id, organizacion_id);
CREATE INDEX IF NOT EXISTS ventas_usuario_organizacion_idx
    ON public.ventas (usuario_id, organizacion_id);

COMMIT;