BEGIN;

SELECT plan(2);

INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
)
VALUES (
    '30000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'google-oauth-signup@example.test',
    NULL,
    '{"provider":"google","providers":["google"]}',
    '{}'
);

SELECT ok(
    EXISTS (
        SELECT 1
        FROM auth.users
        WHERE id = '30000000-0000-4000-8000-000000000001'
    ),
    'Google OAuth identity can be saved without a password or organization metadata'
);

SELECT is(
    (
        SELECT count(*)
        FROM public.usuarios
        WHERE auth_user_id = '30000000-0000-4000-8000-000000000001'
    ),
    0::bigint,
    'Google OAuth signup is provisioned by the application after Auth creates the identity'
);

SELECT * FROM finish();

ROLLBACK;
