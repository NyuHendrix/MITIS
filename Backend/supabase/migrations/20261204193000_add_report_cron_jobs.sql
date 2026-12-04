BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE public.erp_cron_configuracion (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    codigo text NOT NULL CHECK (codigo IN ('reportes_15_dias', 'reportes_fin_mes')),
    activo boolean NOT NULL DEFAULT true,
    hora_utc time NOT NULL DEFAULT '08:00',
    ultima_ejecucion timestamptz,
    configuracion jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(configuracion) = 'object'),
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, codigo)
);

CREATE TABLE public.erp_cron_ejecuciones (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
    configuracion_id uuid REFERENCES public.erp_cron_configuracion(id) ON DELETE SET NULL,
    codigo text NOT NULL,
    estado text NOT NULL CHECK (estado IN ('completado', 'omitido', 'error')),
    detalle jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(detalle) = 'object'),
    creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX erp_cron_ejecuciones_org_created_idx
    ON public.erp_cron_ejecuciones (organizacion_id, creado_en DESC);

CREATE OR REPLACE FUNCTION mitis_private.ejecutar_reportes_programados()
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
    organizacion record;
    config record;
    ejecuciones integer := 0;
    debe_ejecutar boolean;
    fin_mes boolean;
BEGIN
    fin_mes := CURRENT_DATE = (date_trunc('month', CURRENT_DATE) + interval '1 month - 1 day')::date;

    FOR organizacion IN
        SELECT id FROM public.organizaciones
    LOOP
        FOR config IN
            SELECT *
            FROM public.erp_cron_configuracion
            WHERE organizacion_id = organizacion.id AND activo
        LOOP
            debe_ejecutar := false;

            IF config.codigo = 'reportes_15_dias' THEN
                debe_ejecutar := ((CURRENT_DATE - date '2026-01-01') % 15 = 0);
            ELSIF config.codigo = 'reportes_fin_mes' THEN
                debe_ejecutar := fin_mes;
            END IF;

            IF debe_ejecutar THEN
                INSERT INTO public.erp_cron_ejecuciones (
                    organizacion_id, configuracion_id, codigo, estado, detalle
                )
                VALUES (
                    organizacion.id,
                    config.id,
                    config.codigo,
                    'completado',
                    jsonb_build_object(
                        'fecha', CURRENT_DATE,
                        'programado', true,
                        'destino', 'gmail_api',
                        'estado_entrega', 'pendiente_integracion'
                    )
                );

                INSERT INTO public.bitacora_integracion (
                    organizacion_id, fuente, resultado, detalle
                )
                VALUES (
                    organizacion.id,
                    'cron_reportes',
                    'correcto',
                    jsonb_build_object(
                        'codigo', config.codigo,
                        'fecha', CURRENT_DATE
                    )
                );

                UPDATE public.erp_cron_configuracion
                SET ultima_ejecucion = now(), actualizado_en = now()
                WHERE id = config.id;

                ejecuciones := ejecuciones + 1;
            END IF;
        END LOOP;
    END LOOP;

    RETURN ejecuciones;
END;
$$;

REVOKE ALL ON FUNCTION mitis_private.ejecutar_reportes_programados()
    FROM PUBLIC, anon, authenticated;

ALTER TABLE public.erp_cron_configuracion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_cron_ejecuciones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.erp_cron_configuracion FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.erp_cron_ejecuciones FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.erp_cron_configuracion TO authenticated;
GRANT SELECT ON TABLE public.erp_cron_ejecuciones TO authenticated;

CREATE POLICY erp_cron_configuracion_tenant_select
    ON public.erp_cron_configuracion FOR SELECT TO authenticated
    USING (mitis_private.has_organization_role(
        organizacion_id,
        ARRAY['admin', 'analista', 'auditor']
    ));
CREATE POLICY erp_cron_configuracion_admin_all
    ON public.erp_cron_configuracion FOR ALL TO authenticated
    USING (mitis_private.has_organization_role(organizacion_id, ARRAY['admin']))
    WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY['admin']));

CREATE POLICY erp_cron_ejecuciones_tenant_select
    ON public.erp_cron_ejecuciones FOR SELECT TO authenticated
    USING (mitis_private.has_organization_role(
        organizacion_id,
        ARRAY['admin', 'analista', 'auditor']
    ));

INSERT INTO public.erp_cron_configuracion (
    organizacion_id, codigo, activo, hora_utc, configuracion
)
SELECT
    o.id,
    configuracion.codigo,
    true,
    '08:00',
    '{}'::jsonb
FROM public.organizaciones o
CROSS JOIN (
    VALUES ('reportes_15_dias'), ('reportes_fin_mes')
) AS configuracion(codigo)
ON CONFLICT (organizacion_id, codigo) DO NOTHING;

DO $$
BEGIN
    PERFORM cron.unschedule(j.jobid)
    FROM cron.job j
    WHERE j.jobname = 'mitis-reportes-programados';

    PERFORM cron.schedule(
        'mitis-reportes-programados',
        '0 8 * * *',
        'SELECT mitis_private.ejecutar_reportes_programados()'
    );
END;
$$;

COMMIT;
