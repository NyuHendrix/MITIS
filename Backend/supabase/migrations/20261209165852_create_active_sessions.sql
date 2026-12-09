BEGIN;

CREATE TABLE IF NOT EXISTS public.sesiones_activas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    organizacion_id uuid NOT NULL,
    rol varchar(50) NOT NULL,
    creada_en timestamptz NOT NULL DEFAULT now(),
    expira_en timestamptz NOT NULL,
    ultima_uso timestamptz NOT NULL DEFAULT now(),
    ip_hash text,
    ua_hash text,
    activa boolean NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_sesiones_activas_usuario
    ON public.sesiones_activas (usuario_id, activa);
CREATE INDEX IF NOT EXISTS idx_sesiones_activas_expira
    ON public.sesiones_activas (expira_en)
    WHERE activa = true;

ALTER TABLE public.sesiones_activas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.sesiones_activas FROM PUBLIC, anon, authenticated;

COMMIT;