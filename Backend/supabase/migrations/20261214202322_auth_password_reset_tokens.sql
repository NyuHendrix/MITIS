BEGIN;

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    token_hash char(64) NOT NULL UNIQUE,
    creado_en timestamptz NOT NULL DEFAULT now(),
    expira_en timestamptz NOT NULL,
    usado_en timestamptz
);

CREATE INDEX IF NOT EXISTS password_reset_tokens_usuario_activo_idx
    ON public.password_reset_tokens (usuario_id)
    WHERE usado_en IS NULL;

CREATE INDEX IF NOT EXISTS password_reset_tokens_expira_idx
    ON public.password_reset_tokens (expira_en);

ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.password_reset_tokens FROM PUBLIC, anon, authenticated;

COMMIT;