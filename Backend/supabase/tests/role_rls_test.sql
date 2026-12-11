BEGIN;

SELECT plan(5);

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

UPDATE public.profiles
SET company_id = '40000000-0000-4000-8000-000000000011'
WHERE id = '40000000-0000-4000-8000-000000000003';

INSERT INTO public.companies (id, name, owner_id)
VALUES
    ('40000000-0000-4000-8000-000000000011', 'Empresa A', '40000000-0000-4000-8000-000000000002'),
    ('40000000-0000-4000-8000-000000000012', 'Empresa B', NULL)
ON CONFLICT (id) DO NOTHING;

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
    (
        WITH attempted AS (
            UPDATE public.profiles
            SET role = 'admin'
            WHERE id = '40000000-0000-4000-8000-000000000003'
            RETURNING id
        )
        SELECT count(*)
        FROM attempted
    ),
    0::bigint,
    'A collaborator cannot change their role'
);

SELECT is(
    (
        WITH attempted AS (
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
            RETURNING id
        )
        SELECT count(*)
        FROM attempted
    ),
    0::bigint,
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

SELECT * FROM finish();

ROLLBACK;
