# MITIS Backend

## Base de datos Supabase

El esquema PostgreSQL versionado vive en [`supabase/migrations`](supabase/migrations).
Incluye las entidades del sistema, aislamiento multi-tenant mediante RLS, bitacoras,
gobernanza de datos y el bucket privado de reportes. El diccionario de datos, el
diagrama entidad-relacion y los pasos de despliegue estan en
[`docs/database.md`](docs/database.md).
La autenticacion Express tambien requiere `sesiones_activas`, incluida en las
migraciones para que el login pueda guardar y revocar sesiones.
La cookie de sesion es temporal del navegador; cerrar el navegador normalmente
la elimina, y el backend limita la validez de la sesion a ocho horas. El cierre
explicito tambien revoca la fila y limpia la cookie.

## Variables de entorno

Hay dos archivos separados porque el backend y Vite se ejecutan en procesos distintos:

- `Backend/.env` contiene configuración privada del servidor Node: `DATABASE_URL`,
  `JWT_SECRET` y secretos de proveedores. Cópialo de `Backend/.env.example`.
- `Frontend/.env` contiene únicamente variables `VITE_*`; Vite las publica en el
  navegador. Nunca pongas aquí contraseñas PostgreSQL, `service_role`, claves secretas
  de proveedores, `JWT_SECRET` ni `SUPABASE_DB_PASSWORD`. Para Supabase usa solo la
  URL y la publishable key (`sb_publishable_...`) o la antigua `anon`.
- `DATABASE_URL` es el URI de conexión PostgreSQL usado por la aplicación. No es la
  URL HTTP del proyecto Supabase ni la contraseña de tu cuenta.
- `SUPABASE_DB_PASSWORD` es la contraseña PostgreSQL del proyecto y se usa solo al
  desplegar migraciones remotas con Supabase CLI. No es la contraseña del correo.
  Configúrala temporalmente en la terminal que ejecuta el CLI; no pertenece a ninguno
  de los dos archivos `.env` y no es necesaria para arrancar el backend.

Para registrar la contraseña de base de datos de forma temporal en PowerShell:

```powershell
$securePassword = Read-Host "Contraseña PostgreSQL de Supabase" -AsSecureString
$passwordPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$env:SUPABASE_DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPtr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPtr)
npx supabase db push --remote
Remove-Item Env:SUPABASE_DB_PASSWORD
```

La variable solo queda en esa sesión de PowerShell y no se escribe en `.env`, en el
historial ni en el repositorio. Usa `npx supabase db push --remote --dry-run` primero
si quieres revisar qué migraciones se aplicarían; la última pendiente de este
repositorio es `20261216120000_harden_anonymous_user_isolation.sql`. Después del
despliegue local puedes ejecutar las pruebas pgTAP de aislamiento siguiendo
[`docs/database.md`](docs/database.md#pruebas-de-base-de-datos-pgtap).

Para validar y desplegar:

```powershell
Push-Location Backend
npx supabase@latest start
npx supabase@latest db reset
npm test
npx supabase@latest link --project-ref <project-ref>
npx supabase@latest db push --remote
Pop-Location
```

El CLI v3 solo aplica cambios remotos cuando se indica `--remote`; usa una
confirmacion explicita antes de modificar el proyecto enlazado. La URL de
PostgreSQL y los secretos de Supabase deben mantenerse fuera del repositorio.
La migracion crea el esquema desde cero o adapta el esquema legado conservando
sus datos. `supabase/seed.sql` es solo para desarrollo local y no se ejecuta con
`db push`.

El acceso con Google usa Supabase Auth para verificar la identidad y conserva las
sesiones, roles y API de Express existentes. Configura `SUPABASE_URL` y
`SUPABASE_ANON_KEY` en el backend junto con `VITE_SUPABASE_*` en el frontend. El
backend nunca necesita la clave `service_role`. `usuarios.auth_user_id` ya relaciona
cada cuenta local con `auth.users`, así que Google OAuth no requiere una migración
destructiva ni cambios a las tablas existentes.

## Pagos sandbox

Instala las dependencias y configura las variables descritas en `.env.example`.

```powershell
Push-Location Backend
npm install
Pop-Location
```

- Stripe: crea una cuenta sandbox, obtén `sk_test_*` en Developers > API keys y usa
  un webhook endpoint temporal con `stripe listen --forward-to localhost:3000/api/payments/stripe/webhook`.
- PayPal: crea cuentas Sandbox en PayPal Developer, usa el Client ID/Secret de tu app
  sandbox y registra el webhook apuntando a `http://tu-tunel/api/payments/paypal/webhook`.
- El frontend usa `VITE_PAYPAL_CLIENT_ID` solamente para cargar el SDK de sandbox.
- Nunca expongas `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `PAYPAL_CLIENT_SECRET` o `PAYPAL_WEBHOOK_ID` en variables `VITE_*`.

### Instalar y ejecutar Stripe CLI en Windows

En PowerShell instala el CLI con WinGet:

```powershell
winget install Stripe.StripeCLI
```

Abre una terminal nueva y verifica que esté disponible:

```powershell
stripe --version
stripe login
```

Con el backend corriendo en el puerto `3000`, inicia el reenvío de webhooks:

```powershell
stripe listen --forward-to localhost:3000/api/payments/stripe/webhook
```

Copia el valor `whsec_...` que imprime el comando a `STRIPE_WEBHOOK_SECRET`
en `Backend/.env`. Mantén este proceso activo durante las pruebas.

Ejecuta la migración antes de probar:

```powershell
Push-Location Backend
npx supabase@latest db reset
Pop-Location
```