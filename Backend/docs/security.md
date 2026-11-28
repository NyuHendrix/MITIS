# Seguridad del Backend

## Autenticación JWT y RBAC
- Se usa JWT firmado con secreto rotativo almacenado en `.env`.
- Los tokens incluyen `sub` (usuario), `org_id` (organización) y `roles`.
- RBAC valida permisos en middleware antes de ejecutar cada controlador.

## Aislamiento multi-tenant
- Cada tabla expone `organizacion_id` y se aplica RLS en PostgreSQL.
- Todas las consultas incluyen `WHERE organizacion_id = ?` usando el valor del JWT.
- El superadmin accede a datos cruzados solo mediante endpoints dedicados y auditados.

## Validación de entrada con Joi
- Los esquemas Joi validan body, query y params antes del controlador.
- Se rechazan campos desconocidos (`stripUnknown: false`) para evitar inyección.
- Mensajes de error normalizados sin detalles internos.

## Rate limiting y cabeceras de seguridad
- `express-rate-limit` limita intentos por IP y endpoint.
- `helmet` añade HSTS, CSP, X-Frame-Options y otras cabeceras.
- Credenciales de sesión viajan solo en cookies `HttpOnly` + `Secure` + `SameSite=Strict`.

## Gestión de secretos
- Variables sensibles en `.env` (nunca en el repositorio).
- `.env.example` documenta las claves requeridas sin valores reales.
- CI/CD y producción usan GitHub Secrets para inyectar credenciales.

