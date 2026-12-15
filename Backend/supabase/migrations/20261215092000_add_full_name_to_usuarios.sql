BEGIN;

ALTER TABLE public.usuarios
    ADD COLUMN IF NOT EXISTS nombre_completo text;

COMMIT;
