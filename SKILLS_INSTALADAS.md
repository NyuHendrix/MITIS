# Skills de Supabase instaladas

Las siguientes skills de [`supabase/agent-skills`](https://github.com/supabase/agent-skills)
están instaladas globalmente y disponibles para GitHub Copilot:

| Skill | Uso |
|---|---|
| `supabase` | Desarrollo y diagnóstico de Supabase Auth, Database, Storage, Edge Functions, Realtime y migraciones. |
| `supabase-postgres-best-practices` | Buenas prácticas para SQL, diseño de esquemas, RLS, índices, conexiones y rendimiento de PostgreSQL. |

El alcance global se verificó con `npx skills list --global`. El intento de añadirlas
al proyecto con `npx skills add supabase/agent-skills` no pudo clonar el repositorio
por una protección de Git; no fue necesario repetirlo porque ambas ya están
instaladas globalmente.
