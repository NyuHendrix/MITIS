# Seguridad del Backend

## Autenticación, roles y aislamiento multi-tenant
- La API existente firma JWT propios y verifica su firma antes de aplicar RBAC.
- Las consultas de la API deben filtrar por `organizacion_id` obtenido del JWT.
- La migración activa RLS en todas las tablas de `public`. Sus políticas del Data API
  reconocen usuarios de Supabase Auth vinculados mediante `usuarios.auth_user_id`;
  sin ese vínculo las políticas deniegan el acceso.
- El trigger de alta de Supabase Auth solo lee `raw_app_meta_data.organizacion_id`
  y `raw_app_meta_data.rol`, y valida ambos contra los catálogos. Esos valores debe
  establecerlos un proceso confiable; nunca uses `user_metadata` para autorizar.
- El JWT propio de la API no equivale a un JWT de Supabase. No se debe presentar
  directamente al Data API ni asumir que RLS limita una conexión de servidor con
  privilegios `postgres`/`BYPASSRLS`. La API debe permanecer en servidor, usar
  consultas parametrizadas con filtro de organización y no exponer credenciales de DB.
- No se permite el acceso cruzado a organizaciones. Las claves foráneas compuestas
  también impiden asociar ventas, usuarios y cargas de otro tenant.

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
- La clave `service_role` y la contraseña de PostgreSQL solo se usan en servidores
  confiables; nunca se envían al navegador.

## Datos sensibles, bitácoras y reportes
- `usuarios.password_hash` solo lo necesita la API privada y no tiene privilegios
  de lectura para el rol `authenticated` del Data API.
- Las bitácoras guardan resúmenes; no deben almacenar prompts, secretos ni datos
  personales crudos. `auditoria` no permite UPDATE ni DELETE ordinarios.
- Los PDFs se guardan en el bucket privado `mitis-reportes`. La tabla conserva la
  ruta del objeto y su vencimiento, no una URL pública permanente. El backend debe
  emitir enlaces firmados de vida corta y eliminar los objetos vencidos.
- Las solicitudes de supresión conservan el estado y las fechas para gobernanza;
  la anonimización/eliminación final requiere el flujo operativo documentado en
  [`governance-ley-8968.md`](governance-ley-8968.md).

