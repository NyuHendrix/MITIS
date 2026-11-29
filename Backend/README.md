# MITIS Backend

## Base de datos Supabase

El esquema PostgreSQL versionado vive en [`supabase/migrations`](../supabase/migrations).
Incluye las entidades del sistema, aislamiento multi-tenant mediante RLS, bitacoras,
gobernanza de datos y el bucket privado de reportes. El diccionario de datos, el
diagrama entidad-relacion y los pasos de despliegue estan en
[`docs/database.md`](docs/database.md).

Para validar y desplegar:

```powershell
npx supabase@latest start
npx supabase@latest db reset
Push-Location Backend; npm test; Pop-Location
npx supabase@latest link --project-ref <project-ref>
npx supabase@latest db push --remote
```

El CLI v3 solo aplica cambios remotos cuando se indica `--remote`; usa una
confirmacion explicita antes de modificar el proyecto enlazado. La URL de
PostgreSQL y los secretos de Supabase deben mantenerse fuera del repositorio.
La migracion crea el esquema desde cero o adapta el esquema legado conservando
sus datos. `supabase/seed.sql` es solo para desarrollo local y no se ejecuta con
`db push`.