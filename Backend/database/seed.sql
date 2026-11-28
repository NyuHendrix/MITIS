-- Organización de ejemplo
INSERT INTO organizaciones (id, nombre, identificacion_legal)
VALUES ('11111111-1111-1111-1111-111111111111', 'PYME Ejemplo S.A.', '3-101-123456');

-- Usuario administrador (password: Admin123!  — hash generado con bcrypt)
INSERT INTO usuarios (organizacion_id, email, password_hash, rol)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'admin@ejemplo.com',
  '$2b$10$EjemploDeHashBcryptParaAdmin123!',
  'admin'
);

-- Productos
INSERT INTO productos (organizacion_id, nombre, precio_unitario, costo_unitario)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Producto A', 15000, 9000),
  ('11111111-1111-1111-1111-111111111111', 'Producto B', 22000, 15000);

-- Ventas de ejemplo
INSERT INTO ventas (organizacion_id, producto_id, usuario_id, fecha, cantidad, precio_total, origen)
SELECT
  '11111111-1111-1111-1111-111111111111',
  p.id,
  u.id,
  CURRENT_DATE - INTERVAL '1 day',
  2,
  30000,
  'csv'
FROM productos p, usuarios u
WHERE p.nombre = 'Producto A' AND u.email = 'admin@ejemplo.com'
LIMIT 1;