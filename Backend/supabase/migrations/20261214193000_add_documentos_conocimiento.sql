BEGIN;

CREATE TABLE public.documentos_conocimiento (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    titulo text NOT NULL
        CHECK (btrim(titulo) <> '' AND char_length(titulo) <= 200),
    contenido text NOT NULL
        CHECK (btrim(contenido) <> '' AND char_length(contenido) <= 50000),
    activo boolean NOT NULL DEFAULT true,
    creado_por uuid,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (creado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (creado_por)
);

CREATE INDEX documentos_conocimiento_org_activo_idx
    ON public.documentos_conocimiento (organizacion_id, actualizado_en DESC)
    WHERE activo;

CREATE TRIGGER documentos_conocimiento_actualizado
    BEFORE UPDATE ON public.documentos_conocimiento
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();

ALTER TABLE public.documentos_conocimiento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.documentos_conocimiento FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.documentos_conocimiento TO authenticated;

CREATE POLICY documentos_conocimiento_tenant_select
    ON public.documentos_conocimiento FOR SELECT TO authenticated
    USING (mitis_private.has_organization_role(organizacion_id, ARRAY['admin', 'analista', 'auditor']));

CREATE POLICY documentos_conocimiento_admin_insert
    ON public.documentos_conocimiento FOR INSERT TO authenticated
    WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY['admin']));

CREATE POLICY documentos_conocimiento_admin_update
    ON public.documentos_conocimiento FOR UPDATE TO authenticated
    USING (mitis_private.has_organization_role(organizacion_id, ARRAY['admin']))
    WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY['admin']));

CREATE POLICY documentos_conocimiento_admin_delete
    ON public.documentos_conocimiento FOR DELETE TO authenticated
    USING (mitis_private.has_organization_role(organizacion_id, ARRAY['admin']));

COMMIT;