INSERT INTO public.roles (codigo, nombre, descripcion)
VALUES
    ('admin', 'Administrador', 'Administra la organizacion, usuarios y catalogos.'),
    ('analista', 'Colaborador', 'Consulta indicadores y gestiona cargas de datos.'),
    ('vendedor', 'Cliente', 'Registra ventas y consulta datos autorizados.'),
    ('auditor', 'Auditor', 'Consulta bitacoras y registros de gobernanza.')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO public.canales (codigo, nombre)
VALUES
    ('presencial', 'Presencial'),
    ('transferencia', 'Transferencia'),
    ('tarjeta', 'Tarjeta')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO public.agentes (codigo, nombre, proposito, proveedor_ia)
VALUES
    ('breidy', 'Breidy', 'Orquesta consultas deterministas del negocio.', 'groq'),
    ('lector_facturas', 'Lector de facturas', 'Extrae y valida datos de comprobantes.', 'groq'),
    ('analista_margen', 'Analista de margen', 'Analiza costos, precios y rentabilidad.', 'groq'),
    ('narrador_reportes', 'Narrador de reportes', 'Resume indicadores verificados.', 'groq'),
    ('chat_documentos', 'Chat con documentos', 'Responde con evidencia de documentos autorizados.', 'groq'),
    ('asistente_soporte', 'Asistente de soporte', 'Guia sobre el uso seguro de MITIS.', 'groq'),
    ('cumplimiento', 'Cumplimiento', 'Gestiona consentimientos y solicitudes de datos.', 'groq'),
    ('mapeo_csv', 'Mapeo de CSV', 'Sugiere mapeos y valida archivos de ventas.', 'groq'),
    ('pulso_sereno', 'Pulso sereno', 'Resume actividad y alertas operativas.', 'groq')
ON CONFLICT (codigo) DO UPDATE
SET nombre = EXCLUDED.nombre,
    proposito = EXCLUDED.proposito,
    proveedor_ia = EXCLUDED.proveedor_ia;

INSERT INTO public.organizaciones (id, nombre, auth0_org_id)
VALUES ('11111111-1111-4111-8111-111111111111', 'PYME de prueba MITIS', 'seed-mitis-demo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.productos
    (id, organizacion_id, nombre, categoria, precio_unitario, costo_unitario)
VALUES
    (
        '22222222-2222-4222-8222-222222222221',
        '11111111-1111-4111-8111-111111111111',
        'Producto de prueba A',
        'Pruebas',
        15000.00,
        9000.00
    ),
    (
        '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111',
        'Producto de prueba B',
        'Pruebas',
        22000.00,
        NULL
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.ventas
    (id, organizacion_id, producto_id, canal_id, fecha, cantidad,
     precio_unitario, costo_unitario, precio_total, origen)
SELECT
    v.id,
    '11111111-1111-4111-8111-111111111111',
    p.id,
    c.id_canal,
    CURRENT_DATE - v.dias_atras,
    v.cantidad,
    v.precio_unitario,
    v.costo_unitario,
    v.precio_unitario * v.cantidad,
    'manual'
FROM (
    VALUES
        ('33333333-3333-4333-8333-333333333331'::uuid, 1, 2, 15000.00::numeric, 9000.00::numeric),
        ('33333333-3333-4333-8333-333333333332'::uuid, 3, 1, 22000.00::numeric, NULL::numeric)
) AS v(id, dias_atras, cantidad, precio_unitario, costo_unitario)
JOIN public.productos AS p
    ON p.id = CASE WHEN v.cantidad = 2
        THEN '22222222-2222-4222-8222-222222222221'::uuid
        ELSE '22222222-2222-4222-8222-222222222222'::uuid
    END
JOIN public.canales AS c ON c.codigo = 'presencial'
ON CONFLICT (id) DO NOTHING;
