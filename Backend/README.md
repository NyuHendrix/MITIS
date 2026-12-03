# MITIS Backend

## Base de datos Supabase

El esquema PostgreSQL versionado vive en [`supabase/migrations`](supabase/migrations).
Incluye las entidades del sistema, aislamiento multi-tenant mediante RLS, bitacoras,
gobernanza de datos y el bucket privado de reportes. El diccionario de datos, el
diagrama entidad-relacion y los pasos de despliegue estan en
[`docs/database.md`](docs/database.md).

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

Ejecuta la migración antes de probar:

```powershell
Push-Location Backend
npx supabase@latest db reset
Pop-Location
```