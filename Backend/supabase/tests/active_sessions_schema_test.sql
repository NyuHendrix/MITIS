BEGIN;
SELECT plan(4);

SELECT has_table(
    'public',
    'sesiones_activas',
    'la tabla de sesiones activas existe'
);

SELECT ok(
    (SELECT relrowsecurity
     FROM pg_catalog.pg_class
     WHERE oid = 'public.sesiones_activas'::regclass),
    'las sesiones activas tienen RLS habilitado'
);

SELECT ok(
    NOT has_table_privilege('anon', 'public.sesiones_activas', 'SELECT'),
    'anon no puede leer sesiones activas'
);

SELECT ok(
    NOT has_table_privilege('authenticated', 'public.sesiones_activas', 'SELECT'),
    'authenticated no puede leer sesiones activas'
);

SELECT * FROM finish();
ROLLBACK;
