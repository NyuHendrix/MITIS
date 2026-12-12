BEGIN;
SELECT plan(4);

SELECT ok(
    EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class AS c
        JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'mitis_private'
          AND c.relname = 'google_workspace_tokens'
          AND c.relkind = 'r'
    ),
    'los tokens de Google se guardan en el esquema privado'
);

SELECT ok(
    (SELECT c.relrowsecurity
     FROM pg_catalog.pg_class AS c
     JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
     WHERE n.nspname = 'mitis_private'
       AND c.relname = 'google_workspace_tokens'),
    'RLS está habilitado para los tokens de Google'
);

SELECT ok(
    NOT has_table_privilege('anon', 'mitis_private.google_workspace_tokens', 'SELECT'),
    'anon no puede leer los tokens de Google'
);

SELECT ok(
    NOT has_table_privilege('authenticated', 'mitis_private.google_workspace_tokens', 'SELECT'),
    'authenticated no puede leer los tokens desde la Data API'
);

SELECT * FROM finish();
ROLLBACK;
