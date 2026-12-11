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
- `VITE_PAYMENTS_API_URL`: base de pagos; predeterminado `http://localhost:3000/api`.
- `VITE_PAYPAL_CLIENT_ID`: identificador público de PayPal para cargar el SDK; no es el secret.
- `VITE_USE_MOCKS=true`: usa datos simulados en memoria, sin requerir el backend.
- `VITE_USE_MOCKS=false`: usa la API real y JWT.
- `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`: URL y publishable key (`sb_publishable_...`) de Supabase Auth. También se acepta la clave heredada `anon`.
- `VITE_ENABLE_DEMO=false`: habilita solo los indicadores de demostración donde se implemente explícitamente; no cambia el origen de autenticación.

Vite publica todos los valores `VITE_*` dentro del JavaScript del navegador. Nunca
coloques aquí contraseñas, `service_role`, claves secretas de proveedores, claves JWT
ni `SUPABASE_DB_PASSWORD`. Esas variables, junto con `DATABASE_URL`, pertenecen a
`Backend/.env` (ver `Backend/README.md`).

### Acceso con Google

1. En `Frontend/.env`, reemplaza los valores vacíos o de ejemplo de `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` por los de tu proyecto Supabase. No compartas la clave en chats ni la publiques en el repositorio.
2. En Supabase, habilita **Authentication → Sign In / Providers → Google** y configura el Client ID y Client Secret OAuth de Google.
3. En **Authentication → URL Configuration**, añade `http://localhost:5173/auth/callback` y `http://127.0.0.1:5173/auth/callback` como URLs de redirección permitidas (y añade también la URL de producción cuando corresponda).
4. En Google Cloud, configura como URI de redirección autorizada el callback que muestra Supabase para el proveedor Google: `https://<project-ref>.supabase.co/auth/v1/callback`.
5. Reinicia Vite (`Ctrl+C` y luego `npm run dev` desde `Frontend`) después de modificar `.env`; Vite solo carga estas variables al iniciar.

El backend también necesita
`SUPABASE_URL` y `SUPABASE_ANON_KEY` para verificar el token antes de enlazar la identidad
con Express; los tokens se intercambian por la sesión de Express HttpOnly. Los nuevos
usuarios completan los datos del comercio y aceptan los documentos legales antes del alta.
El acceso no fuerza la pantalla de selección de cuenta: Google puede mostrarla si no hay
una sesión activa o hay varias cuentas disponibles.
Los borradores de acceso se guardan en `localStorage`; contraseñas y confirmaciones nunca
se guardan y deben volver a ingresarse después de una recarga.

## Roles de demostración

- Administrador: acceso completo dentro de su organización.
- Colaborador: carga CSV, catálogo, agentes y consulta.
- Cliente/contador: panel, reportes compartidos y Breidy.
- Auditor: panel, bitácoras e integraciones en solo lectura.

El modo de demostración se habilita aparte de la autenticación real; `VITE_USE_MOCKS`
debe ser `false` para usar el backend real.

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
