# MITIS Frontend

Aplicación React 18 + Vite del proyecto MITIS.

## Ejecutar

```bash
npm install
cp .env.example .env
npm run dev
```

La interfaz queda disponible en `http://localhost:5173`.

## Variables de entorno

- `VITE_API_URL`: base del backend Express; predeterminado `http://localhost:3000/api/v1`.
- `VITE_USE_MOCKS=true`: usa datos simulados en memoria, sin requerir el backend.
- `VITE_USE_MOCKS=false`: usa la API real y JWT.
- `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`: Supabase Auth para Google OAuth. Usa únicamente la clave publicable (`sb_publishable_...` o anon); nunca una `service_role`.
- `VITE_ENABLE_DEMO=false`: conserva el modo demo separado de las llamadas principales.

Nunca agregues secretos al frontend.

### Acceso con Google

Configura el proveedor Google en Supabase Auth. Añade `http://localhost:5173/auth/callback`
y la URL pública equivalente a las URL de redirección permitidas de Supabase. En Google
Cloud, usa como URI de redirección autorizada el callback de Supabase
(`https://<project-ref>.supabase.co/auth/v1/callback`). El backend también necesita
`SUPABASE_URL` y `SUPABASE_ANON_KEY` para verificar el token antes de enlazar la identidad
con Express; los tokens se intercambian por la sesión de Express HttpOnly. Los nuevos
usuarios completan los datos del comercio y aceptan los documentos legales antes del alta.
Los borradores de acceso se guardan en `localStorage`; contraseñas y confirmaciones nunca
se guardan y deben volver a ingresarse después de una recarga.

## Roles de demostración

- Administrador: acceso completo dentro de su organización.
- Colaborador: carga CSV, catálogo, agentes y consulta.
- Cliente/contador: panel, reportes compartidos y Breidy.
- Auditor: panel, bitácoras e integraciones en solo lectura.

En desarrollo aparece un selector **Rol demo** en la barra superior.

## Scripts

- `npm run dev`: servidor en `http://localhost:5173`.
- `npm run build`: compilación de producción.
- `npm run lint`: revisión ESLint.
- `npm test`: Vitest una sola vez.
- `npm run test:watch`: Vitest interactivo.

## Rutas principales

- Autenticación: `/login`, `/registro`, `/recuperar`, `/nueva-contrasena`, `/contrasena-actualizada`
- Operación: `/`, `/dashboard`, `/agentes`, `/agentes/lector-facturas`, `/automatizaciones`
- Datos: `/carga-csv`, `/carga-csv/procesando`, `/breidy`, `/documentos`, `/documentos/:id`
- Gobierno: `/bitacoras`, `/reportes`, `/integraciones`, `/productos-canales`
- Cuenta: `/usuarios-roles`, `/perfil`, `/baja`
- Estados: `/estado/aprobada`, `/estado/denegada`, `/estado/procesando`
- Legal: `/privacidad`, `/terminos`

Las rutas de acceso denegado usan `/prohibido`. El RBAC visual mejora la experiencia, pero el backend debe validar siempre los permisos reales.
