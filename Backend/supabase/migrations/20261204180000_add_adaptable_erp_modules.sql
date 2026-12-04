BEGIN;

CREATE TABLE public.erp_modulos_configuracion (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    modulo text NOT NULL CHECK (modulo IN ('contabilidad', 'inventario', 'crm', 'rrhh', 'proyectos', 'compras')),
    activo boolean NOT NULL DEFAULT true,
    configuracion jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(configuracion) = 'object'),
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, modulo)
);

CREATE TABLE public.erp_campos_personalizados (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    entidad text NOT NULL CHECK (btrim(entidad) <> ''),
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    etiqueta text NOT NULL CHECK (btrim(etiqueta) <> ''),
    tipo text NOT NULL CHECK (tipo IN ('texto', 'numero', 'fecha', 'booleano', 'opciones')),
    requerido boolean NOT NULL DEFAULT false,
    opciones jsonb NOT NULL DEFAULT '[]'::jsonb,
    activo boolean NOT NULL DEFAULT true,
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, entidad, nombre)
);

CREATE TABLE public.erp_crm_contactos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    correo text,
    telefono text,
    etapa text NOT NULL DEFAULT 'prospecto',
    valor_estimado numeric(14,2) NOT NULL DEFAULT 0 CHECK (valor_estimado >= 0),
    responsable_id uuid REFERENCES public.usuarios(id),
    datos_personalizados jsonb NOT NULL DEFAULT '{}'::jsonb,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.erp_compras_proveedores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    identificacion text,
    correo text,
    telefono text,
    activo boolean NOT NULL DEFAULT true,
    datos_personalizados jsonb NOT NULL DEFAULT '{}'::jsonb,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.erp_compras_ordenes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    proveedor_id uuid NOT NULL REFERENCES public.erp_compras_proveedores(id),
    numero text NOT NULL,
    estado text NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'aprobacion', 'aprobada', 'recibida', 'cancelada')),
    fecha_orden date NOT NULL DEFAULT CURRENT_DATE,
    moneda text NOT NULL DEFAULT 'CRC',
    total numeric(14,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    aprobada_por uuid REFERENCES public.usuarios(id),
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, numero)
);

CREATE TABLE public.erp_inventario_movimientos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    producto_id uuid NOT NULL REFERENCES public.productos(id),
    tipo text NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste')),
    cantidad numeric(14,3) NOT NULL CHECK (cantidad <> 0),
    costo_unitario numeric(12,2),
    motivo text,
    referencia text,
    creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.erp_rrhh_empleados (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    usuario_id uuid REFERENCES public.usuarios(id),
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    puesto text,
    departamento text,
    estado text NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'licencia', 'inactivo')),
    fecha_ingreso date,
    datos_personalizados jsonb NOT NULL DEFAULT '{}'::jsonb,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.erp_proyectos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    descripcion text,
    estado text NOT NULL DEFAULT 'planificacion' CHECK (estado IN ('planificacion', 'activo', 'pausado', 'completado', 'cancelado')),
    responsable_id uuid REFERENCES public.usuarios(id),
    fecha_inicio date,
    fecha_fin date,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    CHECK (fecha_fin IS NULL OR fecha_inicio IS NULL OR fecha_fin >= fecha_inicio)
);

CREATE TABLE public.erp_proyecto_tareas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    proyecto_id uuid NOT NULL REFERENCES public.erp_proyectos(id) ON DELETE CASCADE,
    titulo text NOT NULL CHECK (btrim(titulo) <> ''),
    descripcion text,
    estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_curso', 'bloqueada', 'completada')),
    responsable_id uuid REFERENCES public.usuarios(id),
    fecha_limite date,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX erp_crm_contactos_tenant_stage_idx ON public.erp_crm_contactos (organizacion_id, etapa);
CREATE INDEX erp_compras_ordenes_tenant_state_idx ON public.erp_compras_ordenes (organizacion_id, estado);
CREATE INDEX erp_inventario_movimientos_tenant_product_idx ON public.erp_inventario_movimientos (organizacion_id, producto_id);
CREATE INDEX erp_rrhh_empleados_tenant_state_idx ON public.erp_rrhh_empleados (organizacion_id, estado);
CREATE INDEX erp_proyectos_tenant_state_idx ON public.erp_proyectos (organizacion_id, estado);
CREATE INDEX erp_proyecto_tareas_tenant_project_idx ON public.erp_proyecto_tareas (organizacion_id, proyecto_id);

DO $$
DECLARE
    tabla text;
    tablas text[] := ARRAY[
        'erp_modulos_configuracion', 'erp_campos_personalizados', 'erp_crm_contactos',
        'erp_compras_proveedores', 'erp_compras_ordenes', 'erp_inventario_movimientos',
        'erp_rrhh_empleados', 'erp_proyectos', 'erp_proyecto_tareas'
    ];
BEGIN
    FOREACH tabla IN ARRAY tablas
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tabla);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', tabla);
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', tabla);
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated
             USING (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'', ''analista'', ''vendedor'', ''auditor'']))',
            tabla || '_tenant_select', tabla
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated
             WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'', ''analista'', ''vendedor'']))',
            tabla || '_tenant_insert', tabla
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated
             USING (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'', ''analista'', ''vendedor'']))
             WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'', ''analista'', ''vendedor'']))',
            tabla || '_tenant_update', tabla
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated
             USING (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'']))',
            tabla || '_admin_delete', tabla
        );
    END LOOP;
END;
$$;

COMMIT;
