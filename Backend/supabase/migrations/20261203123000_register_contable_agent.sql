BEGIN;

UPDATE public.agentes
SET proveedor_ia = 'no_aplica';

INSERT INTO public.agentes (codigo, nombre, proposito, proveedor_ia)
VALUES (
    'asistente_contable',
    'Asistente contable',
    'Prepara borradores de cierre con datos registrados y comunica sus limitaciones.',
    'no_aplica'
)
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    proposito = EXCLUDED.proposito,
    proveedor_ia = EXCLUDED.proveedor_ia;

COMMIT;
