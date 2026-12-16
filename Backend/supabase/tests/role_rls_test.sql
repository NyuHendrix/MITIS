BEGIN;

SELECT plan(31);

INSERT INTO public.companies (id, name, owner_id)
VALUES
    ('40000000-0000-4000-8000-000000000011', 'Empresa A', NULL),
    ('40000000-0000-4000-8000-000000000012', 'Empresa B', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.organizaciones (id, nombre)
VALUES
    ('40000000-0000-4000-8000-000000000011', 'Empresa A'),
    ('40000000-0000-4000-8000-000000000012', 'Empresa B')
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.users (
    id, aud, role, email, encrypted_password,
    raw_app_meta_data, raw_user_meta_data
) VALUES
    (
        '40000000-0000-4000-8000-000000000001',
        'authenticated', 'authenticated',
        'admin-role-test@example.test', 'not-a-real-password',
        '{"provider":"email","role":"admin"}',
        '{"full_name":"Admin Test","role":"admin"}'
    ),
    (
        '40000000-0000-4000-8000-000000000002',
        'authenticated', 'authenticated',
        'pyme-a-role-test@example.test', 'not-a-real-password',
        '{"provider":"email"}',
        '{"full_name":"PYME A","company_name":"Empresa A","role":"pyme"}'
    ),
    (
        '40000000-0000-4000-8000-000000000003',
        'authenticated', 'authenticated',
        'collaborator-a-role-test@example.test', 'not-a-real-password',
        '{"provider":"email","company_id":"40000000-0000-4000-8000-000000000011"}',
        '{"full_name":"Colaborador A","role":"colaborador"}'
    ),
    (
        '40000000-0000-4000-8000-000000000004',
        'authenticated', 'authenticated',
        'collaborator-b-role-test@example.test', 'not-a-real-password',
        '{"provider":"email","company_id":"40000000-0000-4000-8000-000000000012"}',
        '{"full_name":"Colaborador B","role":"auditor"}'
    ),
    (
        '40000000-0000-4000-8000-000000000005',
        'authenticated', 'authenticated',
        'admin-company-a-role-test@example.test', 'not-a-real-password',
        '{"provider":"email","role":"admin","company_id":"40000000-0000-4000-8000-000000000011"}',
        '{"full_name":"Admin empresa A"}'
    ),
    (
        '40000000-0000-4000-8000-000000000006',
        'authenticated', 'authenticated',
        'auditor-company-a-role-test@example.test', 'not-a-real-password',
        '{"provider":"email","role":"auditor","company_id":"40000000-0000-4000-8000-000000000011"}',
        '{"full_name":"Auditor empresa A"}'
    ),
    (
        '40000000-0000-4000-8000-000000000007',
        'authenticated', 'authenticated',
        'master-admin-role-test@example.test', 'not-a-real-password',
        '{"provider":"email","role":"admin_maestro"}',
        '{"full_name":"Admin maestro"}'
    );

INSERT INTO public.usuarios (organizacion_id, id_rol, auth_user_id, email, password_hash)
VALUES (
    '40000000-0000-4000-8000-000000000011',
    (SELECT id_rol FROM public.roles WHERE codigo = 'admin_maestro'),
    '40000000-0000-4000-8000-000000000007',
    'master-admin-role-test@example.test',
    'not-a-real-password'
);

SELECT is(
    (SELECT role FROM public.profiles WHERE id = '40000000-0000-4000-8000-000000000002'),
    'pyme',
    'Email signup provisions a PYME profile from user metadata'
);

SELECT is(
    (
        SELECT count(*)
        FROM public.companies
        WHERE owner_id = '40000000-0000-4000-8000-000000000002'
          AND name = 'Empresa A'
    ),
    1::bigint,
    'Email signup creates the company owned by the new user'
);

SELECT is(
    (
        SELECT count(*)
        FROM public.usuarios AS u
        JOIN public.organizaciones AS o ON o.id = u.organizacion_id
        JOIN public.roles AS r ON r.id_rol = u.id_rol
        WHERE u.auth_user_id = '40000000-0000-4000-8000-000000000002'
          AND r.codigo = 'pyme'
    ),
    1::bigint,
    'Email signup provisions the legacy user and organization records'
);

SELECT is(
    (
        SELECT r.codigo
        FROM public.usuarios AS u
        JOIN public.roles AS r ON r.id_rol = u.id_rol
        WHERE u.auth_user_id = '40000000-0000-4000-8000-000000000003'
    ),
    'analista',
    'A collaborator profile keeps the legacy backend collaborator role'
);

SELECT is(
    (SELECT role FROM public.profiles WHERE id = '40000000-0000-4000-8000-000000000006'),
    'auditor',
    'Trusted role metadata can provision an auditor profile'
);

SELECT is(
    (
        SELECT r.codigo
        FROM public.usuarios AS u
        JOIN public.roles AS r ON r.id_rol = u.id_rol
        WHERE u.auth_user_id = '40000000-0000-4000-8000-000000000006'
    ),
    'auditor',
    'The backend role catalog stores the assigned auditor role'
);

UPDATE public.profiles
SET company_id = '40000000-0000-4000-8000-000000000011'
WHERE id = '40000000-0000-4000-8000-000000000002';

INSERT INTO public.collaborators (company_id, profile_id, full_name, email, role)
VALUES
    (
        '40000000-0000-4000-8000-000000000011',
        '40000000-0000-4000-8000-000000000003',
        'Colaborador A',
        'collaborator-a-role-test@example.test',
        'colaborador'
    )
ON CONFLICT DO NOTHING;

SET LOCAL ROLE authenticated;

SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000003', true);

SELECT is(
    (
        SELECT count(*)
        FROM public.companies
        WHERE id = '40000000-0000-4000-8000-000000000012'
    ),
    0::bigint,
    'A collaborator cannot read another company'
);

SELECT is(
    (
        SELECT count(*)
        FROM public.profiles
        WHERE id = '40000000-0000-4000-8000-000000000004'
    ),
    0::bigint,
    'A collaborator cannot read another profile'
);

SELECT is(
    (SELECT role FROM public.profiles WHERE id = '40000000-0000-4000-8000-000000000004'),
    'colaborador',
    'A requested auditor role cannot be self-assigned'
);

SELECT throws_ok(
    $$
        UPDATE public.profiles
        SET role = 'admin'
        WHERE id = '40000000-0000-4000-8000-000000000003'
    $$,
    '42501',
    NULL,
    'A collaborator cannot change their role'
);

SELECT throws_ok(
    $$
        UPDATE public.profiles
        SET company_id = '40000000-0000-4000-8000-000000000012'
        WHERE id = '40000000-0000-4000-8000-000000000003'
    $$,
    '42501',
    NULL,
    'A collaborator cannot reassign themselves to another company'
);

SELECT throws_ok(
    $$
        INSERT INTO public.collaborators (
            company_id, profile_id, full_name, email, role
        )
        VALUES (
            '40000000-0000-4000-8000-000000000011',
            NULL,
            'Intento directo',
            'direct-test@example.test',
            'colaborador'
        )
    $$,
    '42501',
    NULL,
    'A collaborator cannot manage collaborators'
);

SELECT is(
    (
        WITH attempted AS (
            UPDATE public.companies
            SET name = 'Nombre no autorizado'
            WHERE id = '40000000-0000-4000-8000-000000000012'
            RETURNING id
        )
        SELECT count(*)
        FROM attempted
    ),
    0::bigint,
    'A collaborator cannot modify another company'
);

RESET ROLE;

DELETE FROM public.profiles
WHERE id = '40000000-0000-4000-8000-000000000004';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000004', true);

SELECT throws_ok(
    $$
        INSERT INTO public.profiles (id, full_name, email, company_id, role)
        VALUES (
            '40000000-0000-4000-8000-000000000004',
            'Colaborador B',
            'collaborator-b-role-test@example.test',
            '40000000-0000-4000-8000-000000000011',
            'pyme'
        )
    $$,
    '42501',
    NULL,
    'A user without a profile cannot assign themselves to a company'
);

RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000005', true);

SELECT is(
    (SELECT count(*) FROM public.companies WHERE id = '40000000-0000-4000-8000-000000000011'),
    1::bigint,
    'An organization admin can read their own company'
);

SELECT is(
    (SELECT count(*) FROM public.companies WHERE id = '40000000-0000-4000-8000-000000000012'),
    0::bigint,
    'An organization admin cannot read a different company'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000006', true);

SELECT is(
    (SELECT count(*) FROM public.organizaciones WHERE id = '40000000-0000-4000-8000-000000000011'),
    1::bigint,
    'An auditor can read their assigned organization'
);

SELECT is(
    (
        WITH attempted AS (
            UPDATE public.companies
            SET name = 'Auditor no puede editar'
            WHERE id = '40000000-0000-4000-8000-000000000011'
            RETURNING id
        )
        SELECT count(*) FROM attempted
    ),
    0::bigint,
    'An auditor cannot modify organization data'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000007', true);

SELECT is(
    (
        SELECT count(*) FROM public.companies
        WHERE id IN (
            '40000000-0000-4000-8000-000000000011',
            '40000000-0000-4000-8000-000000000012'
        )
    ),
    2::bigint,
    'The admin maestro can read companies across organizations'
);

SELECT is(
    (
        WITH attempted AS (
            UPDATE public.companies
            SET name = 'Cambio global autorizado'
            WHERE id = '40000000-0000-4000-8000-000000000012'
            RETURNING id
        )
        SELECT count(*) FROM attempted
    ),
    1::bigint,
    'The admin maestro can administer companies across organizations'
);

RESET ROLE;
UPDATE public.organizaciones
SET estado_suscripcion = 'expired'
WHERE id = '40000000-0000-4000-8000-000000000011';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000003', true);

SELECT is(
    (SELECT count(*) FROM public.organizaciones WHERE id = '40000000-0000-4000-8000-000000000011'),
    0::bigint,
    'An expired trial blocks tenant records through RLS'
);

RESET ROLE;

-- ---------------------------------------------------------------------------
-- Usuarios anónimos de Supabase (claim is_anonymous) vs usuarios permanentes.
-- Un usuario anónimo no debe aprovisionarse en MITIS ni superar RLS.
-- ---------------------------------------------------------------------------

INSERT INTO auth.users (
    id, aud, role, email, encrypted_password,
    raw_app_meta_data, raw_user_meta_data
) VALUES (
    '40000000-0000-4000-8000-000000000008',
    'authenticated',
    'authenticated',
    NULL,
    'not-a-real-password',
    '{"provider":"anonymous","providers":["anonymous"]}',
    '{"full_name":"Anon Test","role":"pyme","company_name":"Empresa anonima","is_anonymous":"true"}'
);

SELECT is(
    (SELECT count(*) FROM public.profiles WHERE id = '40000000-0000-4000-8000-000000000008'),
    0::bigint,
    'An anonymous signup is not provisioned with a profile'
);

SELECT is(
    (SELECT count(*) FROM public.companies WHERE owner_id = '40000000-0000-4000-8000-000000000008'),
    0::bigint,
    'An anonymous signup is not provisioned with a company'
);

SELECT is(
    (SELECT count(*) FROM public.organizaciones WHERE nombre = 'Empresa anonima'),
    0::bigint,
    'An anonymous signup is not provisioned with an organization'
);

SELECT set_config(
    'request.jwt.claims',
    '{"sub":"40000000-0000-4000-8000-000000000007","is_anonymous":true}',
    true
);

SELECT is(
    mitis_private.is_anonymous_session(),
    true,
    'The is_anonymous JWT claim marks the session as anonymous'
);

SELECT set_config(
    'request.jwt.claims',
    '{"sub":"40000000-0000-4000-8000-000000000007","is_anonymous":"true"}',
    true
);
SELECT set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000007', true);

SET LOCAL ROLE authenticated;

SELECT is(
    mitis_private.has_organization_role('40000000-0000-4000-8000-000000000011', ARRAY['admin']),
    false,
    'The authorization helpers deny anonymous sessions even for a master admin identity'
);

SELECT is(
    (
        SELECT count(*) FROM public.companies
        WHERE id IN (
            '40000000-0000-4000-8000-000000000011',
            '40000000-0000-4000-8000-000000000012'
        )
    ),
    0::bigint,
    'An anonymous session cannot read companies through RLS'
);

SELECT throws_ok(
    $$
        INSERT INTO public.profiles (id, full_name, email, company_id, role)
        VALUES (
            '40000000-0000-4000-8000-000000000008',
            'Anon Test',
            NULL,
            NULL,
            'colaborador'
        )
    $$,
    '42501',
    NULL,
    'An anonymous session cannot create a profile for itself'
);

RESET ROLE;

SELECT set_config(
    'request.jwt.claims',
    '{"sub":"40000000-0000-4000-8000-000000000007","is_anonymous":"si"}',
    true
);

SELECT is(
    mitis_private.is_anonymous_session(),
    false,
    'A malformed is_anonymous claim is parsed without errors and treated as permanent'
);

-- ---------------------------------------------------------------------------
-- Guardas de catálogo: ninguna tabla de negocio queda fuera de la política
-- restrictiva que bloquea las sesiones anónimas.
-- Se excluyen particiones y tablas propiedad de extensiones (p. ej. PostGIS).
-- ---------------------------------------------------------------------------

SELECT is(
    (
        SELECT count(*)::int
        FROM pg_class AS c
        JOIN pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p')
          AND NOT c.relispartition
          AND NOT c.relrowsecurity
          AND NOT EXISTS (
              SELECT 1
              FROM pg_depend AS d
              WHERE d.objid = c.oid AND d.deptype = 'e'
          )
    ),
    0,
    'Every public business table has row level security enabled'
);

SELECT is(
    (
        SELECT count(*)::int
        FROM pg_class AS c
        JOIN pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p')
          AND NOT c.relispartition
          AND c.relrowsecurity
          AND NOT EXISTS (
              SELECT 1
              FROM pg_policies AS p
              WHERE p.schemaname = 'public'
                AND p.tablename = c.relname
                AND p.policyname = 'deny_anonymous_sessions'
                AND p.permissive = 'RESTRICTIVE'
          )
    ),
    0,
    'Every RLS table carries the restrictive deny_anonymous_sessions policy'
);

SELECT * FROM finish();

ROLLBACK;
