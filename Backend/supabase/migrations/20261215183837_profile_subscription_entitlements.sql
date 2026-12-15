BEGIN;

CREATE TABLE IF NOT EXISTS public.planes (
    codigo text PRIMARY KEY CHECK (codigo IN ('esencial', 'profesional', 'empresa')),
    nombre text NOT NULL,
    precio_mensual numeric(10, 2) NOT NULL CHECK (precio_mensual >= 0),
    precio_anual numeric(10, 2) NOT NULL CHECK (precio_anual >= 0),
    moneda char(3) NOT NULL DEFAULT 'USD',
    max_usuarios integer CHECK (max_usuarios IS NULL OR max_usuarios > 0),
    comprobantes_mensuales integer CHECK (comprobantes_mensuales IS NULL OR comprobantes_mensuales > 0),
    activo boolean NOT NULL DEFAULT true
);

INSERT INTO public.planes
    (codigo, nombre, precio_mensual, precio_anual, max_usuarios, comprobantes_mensuales)
VALUES
    ('esencial', 'Esencial', 29, 290, 2, 1000),
    ('profesional', 'Profesional', 79, 790, 10, 10000),
    ('empresa', 'Empresa', 199, 1990, NULL, NULL)
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    precio_mensual = EXCLUDED.precio_mensual,
    precio_anual = EXCLUDED.precio_anual,
    moneda = EXCLUDED.moneda,
    max_usuarios = EXCLUDED.max_usuarios,
    comprobantes_mensuales = EXCLUDED.comprobantes_mensuales,
    activo = true;

CREATE TABLE IF NOT EXISTS public.limites_modelos_ia (
    plan_codigo text NOT NULL REFERENCES public.planes(codigo) ON DELETE CASCADE,
    proveedor text NOT NULL CHECK (proveedor IN ('anthropic', 'openai', 'gemini')),
    tokens_mensuales bigint NOT NULL CHECK (tokens_mensuales > 0),
    PRIMARY KEY (plan_codigo, proveedor)
);

INSERT INTO public.limites_modelos_ia (plan_codigo, proveedor, tokens_mensuales)
VALUES
    ('esencial', 'anthropic', 30000),
    ('esencial', 'openai', 100000),
    ('esencial', 'gemini', 100000),
    ('profesional', 'anthropic', 150000),
    ('profesional', 'openai', 500000),
    ('profesional', 'gemini', 500000),
    ('empresa', 'anthropic', 500000),
    ('empresa', 'openai', 2000000),
    ('empresa', 'gemini', 2000000)
ON CONFLICT (plan_codigo, proveedor) DO UPDATE
SET tokens_mensuales = EXCLUDED.tokens_mensuales;

ALTER TABLE public.organizaciones
    ADD COLUMN IF NOT EXISTS plan_codigo text REFERENCES public.planes(codigo) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS ciclo_facturacion text
        CHECK (ciclo_facturacion IS NULL OR ciclo_facturacion IN ('mensual', 'anual')),
    ADD COLUMN IF NOT EXISTS stripe_customer_id text,
    ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
    ADD COLUMN IF NOT EXISTS periodo_facturacion_inicio timestamptz,
    ADD COLUMN IF NOT EXISTS periodo_facturacion_fin timestamptz,
    ADD COLUMN IF NOT EXISTS cancelar_al_fin_periodo boolean NOT NULL DEFAULT false;

ALTER TABLE public.usuarios
    ADD COLUMN IF NOT EXISTS idioma text NOT NULL DEFAULT 'es'
        CHECK (idioma IN ('es', 'en', 'fr', 'pt', 'zh', 'ar')),
    ADD COLUMN IF NOT EXISTS avatar_path text;

CREATE TABLE IF NOT EXISTS public.cambios_correo_pendientes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    correo_nuevo text NOT NULL CHECK (btrim(correo_nuevo) <> ''),
    token_hash char(64) NOT NULL UNIQUE,
    expira_en timestamptz NOT NULL,
    usado_en timestamptz,
    creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.modelos_ia_organizacion (
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    proveedor text NOT NULL CHECK (proveedor IN ('anthropic', 'openai', 'gemini')),
    activo boolean NOT NULL DEFAULT true,
    seleccionado boolean NOT NULL DEFAULT false,
    actualizado_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (organizacion_id, proveedor)
);

ALTER TABLE public.modelos_ia_organizacion
    ADD COLUMN IF NOT EXISTS seleccionado boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.consumo_ia (
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    proveedor text NOT NULL CHECK (proveedor IN ('anthropic', 'openai', 'gemini')),
    periodo_inicio date NOT NULL,
    tokens_utilizados bigint NOT NULL DEFAULT 0 CHECK (tokens_utilizados >= 0),
    tokens_reservados bigint NOT NULL DEFAULT 0 CHECK (tokens_reservados >= 0),
    tokens_extra bigint NOT NULL DEFAULT 0 CHECK (tokens_extra >= 0),
    solicitudes integer NOT NULL DEFAULT 0 CHECK (solicitudes >= 0),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (organizacion_id, proveedor, periodo_inicio)
);

CREATE TABLE IF NOT EXISTS public.solicitudes_tokens_ia (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    proveedor text NOT NULL CHECK (proveedor IN ('anthropic', 'openai', 'gemini')),
    tokens_solicitados bigint NOT NULL CHECK (tokens_solicitados > 0),
    motivo text NOT NULL CHECK (btrim(motivo) <> ''),
    estado text NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    tokens_aprobados bigint CHECK (tokens_aprobados IS NULL OR tokens_aprobados > 0),
    revisado_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
    revisado_en timestamptz,
    creado_en timestamptz NOT NULL DEFAULT now(),
    CHECK (
        (estado = 'pendiente' AND revisado_en IS NULL)
        OR (estado IN ('aprobada', 'rechazada') AND revisado_en IS NOT NULL)
    ),
    CHECK (estado <> 'aprobada' OR tokens_aprobados IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS consumo_ia_periodo_idx
    ON public.consumo_ia (periodo_inicio, organizacion_id);
CREATE UNIQUE INDEX IF NOT EXISTS modelos_ia_seleccionado_org_idx
    ON public.modelos_ia_organizacion (organizacion_id)
    WHERE seleccionado = true;
CREATE INDEX IF NOT EXISTS solicitudes_tokens_ia_pendientes_idx
    ON public.solicitudes_tokens_ia (creado_en)
    WHERE estado = 'pendiente';

DO $$
DECLARE
    table_name text;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'planes', 'limites_modelos_ia', 'modelos_ia_organizacion',
        'consumo_ia', 'solicitudes_tokens_ia', 'cambios_correo_pendientes'
    ] LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', table_name);
    END LOOP;
END;
$$;

CREATE INDEX IF NOT EXISTS cambios_correo_pendientes_usuario_idx
    ON public.cambios_correo_pendientes (usuario_id, creado_en DESC)
    WHERE usado_en IS NULL;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'mitis-avatars',
    'mitis-avatars',
    false,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

COMMIT;