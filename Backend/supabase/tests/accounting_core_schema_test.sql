BEGIN;
SELECT plan(17);

SELECT ok(
    (SELECT count(*) = 17
     FROM pg_catalog.pg_class AS c
     JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname = ANY (ARRAY[
           'contabilidad_configuracion', 'contabilidad_periodos',
           'contabilidad_cuentas', 'contabilidad_terceros',
           'contabilidad_impuestos', 'contabilidad_documentos',
           'contabilidad_lineas_documento', 'contabilidad_asientos',
           'contabilidad_lineas_asiento', 'contabilidad_cuentas_bancarias',
           'contabilidad_movimientos_bancarios', 'contabilidad_pagos',
           'contabilidad_activos_fijos', 'contabilidad_depreciaciones',
           'contabilidad_nomina_periodos', 'contabilidad_nomina_detalle',
           'contabilidad_declaraciones_fiscales'
       ])),
    'las 17 tablas contables existen'
);

SELECT ok(
    (SELECT count(*) = 17
     FROM pg_catalog.pg_class AS c
     JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname LIKE 'contabilidad_%'
       AND c.relkind = 'r'
       AND c.relrowsecurity),
    'todas las tablas contables tienen RLS habilitado'
);

SELECT ok(
    NOT has_table_privilege('anon', 'public.contabilidad_asientos', 'SELECT'),
    'anon no tiene acceso a los asientos contables'
);

SELECT ok(
    NOT has_table_privilege('anon', 'public.contabilidad_nomina_detalle', 'SELECT'),
    'anon no tiene acceso a la informacion de nomina'
);

SELECT ok(
    has_table_privilege('authenticated', 'public.contabilidad_asientos', 'SELECT'),
    'authenticated tiene el privilegio de lectura, sujeto a RLS'
);

SELECT ok(
    (SELECT count(*) = 1
     FROM pg_catalog.pg_policies
     WHERE schemaname = 'public'
       AND tablename = 'contabilidad_nomina_detalle'
       AND policyname = 'contabilidad_nomina_detalle_tenant_select'
       AND qual LIKE '%admin%'),
    'la nomina limita la lectura a administradores'
);

SELECT ok(
    EXISTS (
        SELECT 1
        FROM pg_catalog.pg_trigger AS t
        JOIN pg_catalog.pg_class AS c ON c.oid = t.tgrelid
        JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'contabilidad_asientos'
          AND t.tgname = 'contabilidad_asientos_validar'
          AND NOT t.tgisinternal
    ),
    'los asientos tienen validacion de balance y periodo'
);

SELECT ok(
    EXISTS (
        SELECT 1
        FROM pg_catalog.pg_trigger AS t
        JOIN pg_catalog.pg_class AS c ON c.oid = t.tgrelid
        JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'contabilidad_lineas_asiento'
          AND t.tgname = 'contabilidad_lineas_asiento_proteger'
          AND NOT t.tgisinternal
    ),
    'las lineas de asientos protegen los registros contabilizados'
);

INSERT INTO public.organizaciones (id, nombre)
VALUES
    ('10000000-0000-4000-8000-000000000001', 'Accounting test A'),
    ('10000000-0000-4000-8000-000000000002', 'Accounting test B');

INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
)
VALUES
    (
        '20000000-0000-4000-8000-000000000001',
        'authenticated', 'authenticated', 'accounting-a@example.test', 'test-hash',
        '{"organizacion_id":"10000000-0000-4000-8000-000000000001","rol":"admin"}',
        '{}'
    ),
    (
        '20000000-0000-4000-8000-000000000002',
        'authenticated', 'authenticated', 'accounting-b@example.test', 'test-hash',
        '{"organizacion_id":"10000000-0000-4000-8000-000000000002","rol":"admin"}',
        '{}'
    );

INSERT INTO public.contabilidad_configuracion (organizacion_id)
VALUES
    ('10000000-0000-4000-8000-000000000001'),
    ('10000000-0000-4000-8000-000000000002');

SET LOCAL ROLE authenticated;
SELECT set_config(
    'request.jwt.claim.sub',
    '20000000-0000-4000-8000-000000000001',
    true
);
SELECT is(
    (SELECT count(*) FROM public.contabilidad_configuracion),
    1::bigint,
    'un administrador solo ve la configuracion de su organizacion'
);
SELECT is(
    (SELECT count(*)
     FROM public.contabilidad_configuracion
     WHERE organizacion_id = '10000000-0000-4000-8000-000000000002'),
    0::bigint,
    'la configuracion de otra organizacion permanece aislada'
);
SELECT throws_ok(
    $$
        INSERT INTO public.contabilidad_periodos (
            organizacion_id, anio_fiscal, numero_periodo, nombre, fecha_inicio, fecha_fin
        )
        VALUES (
            '10000000-0000-4000-8000-000000000002',
            2026, 1, 'Intento cross-tenant', '2026-01-01', '2026-01-31'
        )
    $$,
    '42501',
    NULL,
    'un administrador no puede escribir en otra organizacion'
);
RESET ROLE;

INSERT INTO public.contabilidad_periodos (
    id, organizacion_id, anio_fiscal, numero_periodo, nombre, fecha_inicio, fecha_fin
)
VALUES (
    '30000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    2026, 1, 'Enero 2026', '2026-01-01', '2026-01-31'
);
INSERT INTO public.contabilidad_cuentas (
    id, organizacion_id, codigo, nombre, tipo, naturaleza
)
VALUES
    (
        '40000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001',
        '1000', 'Caja', 'activo', 'deudora'
    ),
    (
        '40000000-0000-4000-8000-000000000002',
        '10000000-0000-4000-8000-000000000001',
        '4000', 'Ingresos', 'ingreso', 'acreedora'
    );
INSERT INTO public.contabilidad_asientos (
    id, organizacion_id, periodo_id, numero, fecha_asiento, descripcion
)
VALUES (
    '50000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'AS-TEST-1', '2026-01-15', 'Asiento de prueba'
);
INSERT INTO public.contabilidad_lineas_asiento (
    organizacion_id, asiento_id, numero_linea, cuenta_id, debe, moneda
)
VALUES (
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    1, '40000000-0000-4000-8000-000000000001', 100, 'CRC'
);
SELECT throws_ok(
    $$
        UPDATE public.contabilidad_asientos
        SET estado = 'contabilizado'
        WHERE id = '50000000-0000-4000-8000-000000000001'
    $$,
    '23514',
    NULL,
    'no se contabiliza un asiento desbalanceado'
);
INSERT INTO public.contabilidad_lineas_asiento (
    organizacion_id, asiento_id, numero_linea, cuenta_id, haber, moneda
)
VALUES (
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    2, '40000000-0000-4000-8000-000000000002', 100, 'CRC'
);
SELECT lives_ok(
    $$
        UPDATE public.contabilidad_asientos
        SET estado = 'contabilizado'
        WHERE id = '50000000-0000-4000-8000-000000000001'
    $$,
    'se permite contabilizar un asiento balanceado en periodo abierto'
);
SELECT is(
    (SELECT estado
     FROM public.contabilidad_asientos
     WHERE id = '50000000-0000-4000-8000-000000000001'),
    'contabilizado',
    'el asiento queda contabilizado'
);
SELECT throws_ok(
    $$
        UPDATE public.contabilidad_lineas_asiento
        SET debe = 99
        WHERE asiento_id = '50000000-0000-4000-8000-000000000001'
          AND numero_linea = 1
    $$,
    '23514',
    NULL,
    'no se alteran lineas de un asiento contabilizado'
);

INSERT INTO public.contabilidad_documentos (
    id, organizacion_id, periodo_id, tipo, numero, fecha_documento,
    moneda, subtotal, impuesto_total, total
)
VALUES (
    '60000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'factura_compra', 'DOC-TEST-1', '2026-01-15', 'CRC', 100, 0, 100
);
INSERT INTO public.contabilidad_lineas_documento (
    organizacion_id, documento_id, cuenta_id, descripcion,
    cantidad, precio_unitario, base_imponible, monto_impuesto
)
VALUES (
    '10000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'Compra de prueba', 1, 100, 100, 0
);
SELECT lives_ok(
    $$
        UPDATE public.contabilidad_documentos
        SET estado = 'contabilizado'
        WHERE id = '60000000-0000-4000-8000-000000000001'
    $$,
    'se contabiliza un documento que cuadra con sus lineas'
);
SELECT throws_ok(
    $$
        DELETE FROM public.contabilidad_documentos
        WHERE id = '60000000-0000-4000-8000-000000000001'
    $$,
    '23514',
    NULL,
    'no se elimina un documento contabilizado'
);

SELECT * FROM finish();
ROLLBACK;
