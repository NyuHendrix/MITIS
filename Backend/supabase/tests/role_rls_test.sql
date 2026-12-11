BEGIN;

SELECT plan(9);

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
        '{"full_name":"Colaborador B","role":"invalid"}'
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
    'An invalid requested role defaults to collaborator'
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
SELECT * FROM finish();

ROLLBACK;
