# MITIS

> *Claridad serena sobre los datos de tu PYME.*

MITIS es una plataforma operativa diseñada para pequeñas y medianas empresas que necesitan **entender su negocio sin perder la calma**. Organiza ventas, productos, indicadores y documentos en un solo espacio, con una red de agentes de IA que responden con datos reales — nunca inventados.

---

## ¿Qué hace?

- 📊 **Gestión de ventas y catálogo** — carga manual, CSV o ingesta automatizada con validación.
- 🎠 **Landing interactiva** — carrusel de imágenes FlexCarousel de React Bits en el hero, con navegación táctil, teclado y WebGL 2.
- 🤖 **Asistente inteligente (Breidy)** — consulta tus datos en lenguaje natural; el orquestador traduce a consultas deterministas sobre PostgreSQL.
- 🧠 **Red de agentes especializados** — lector de facturas, analista de márgenes, narrador de reportes, chat con documentos, cumplimiento legal, mapeo de CSV y pulso operativo.
- 📑 **Reportes ejecutivos** — generación de reportes periódicos con trazabilidad completa.
- 🔒 **Gobernanza de datos personales** — cumplimiento con la Ley N.º 8968 de Costa Rica (consentimiento informado, revocación y anonimización).
- ⚡ **Automatizaciones** — tareas programadas y reportes periódicos gestionados por MITIS.
- 🏢 **Multi-tenant nativo** — cada organización opera en silencio absoluto mediante RLS en PostgreSQL y JWT con RBAC.

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + React Bits FlexCarousel (OGL/WebGL 2) |
| Backend | Node.js + Express |
| Base de datos | PostgreSQL (RLS + triggers de auditoría) |
| Validación | Joi |
| Seguridad | JWT, Helmet, express-rate-limit |
| Agentes/IA | Kimi (Moonshot) para explicar resultados + cálculos y validaciones deterministas |

---

## Arquitectura en una línea

El backend expone una **API REST protegida con JWT y RBAC**. Cada consulta aplica `organizacion_id` extraído del token, reforzado por **Row Level Security (RLS)** en PostgreSQL. Los agentes operan sobre este mismo esquema: leen datos reales, ejecutan lógica determinista y dejan evidencia auditada en cada paso.

Los secretos viven en `.env` y GitHub Secrets. Nunca en el repo.

Para activar las respuestas de Kimi, configura `KIMI_API_KEY` en `Backend/.env`.
El frontend nunca recibe ni almacena esa clave; sin ella, los agentes conservan
sus resultados deterministas y reportan que Kimi no está configurado.
Cada usuario también debe habilitar “Análisis con Breidy IA” en el Centro de
privacidad; de lo contrario, no se envían datos a Kimi.

---

## Estructura del proyecto

```
proyectoFinal/
├── Frontend/          # React 18 + Vite. Dashboard, agentes y reportes
├── Backend/
│   ├── src/           # API, modelos, controladores, middlewares, agentes
│   ├── database/      # Scripts SQL complementarios
│   ├── supabase/      # Configuracion, migraciones y seed local
│   └── docs/          # Documentación técnica (API, seguridad, agentes, gobernanza)
└── README.md
```

---

## Cómo empezar

### 1. Base de datos
```bash
cd Backend
npx supabase@latest start
npx supabase@latest db reset
```

### 2. Backend
```bash
cd Backend
cp .env.example .env
# Edita .env con tus credenciales
npm install
npm run dev
```

### 3. Frontend
```bash
cd Frontend
npm install
npm run dev
```

El frontend estará en `http://localhost:5173` y el backend en `http://localhost:3000`.

---

## Documentación

Toda la documentación técnica está en `Backend/docs/`:

- [`api.md`](Backend/docs/api.md) — endpoints, métodos, body, respuestas y ejemplos curl.
- [`security.md`](Backend/docs/security.md) — JWT, RBAC, RLS, Joi, rate limiting, Helmet y gestión de secretos.
- [`agentes.md`](Backend/docs/agentes.md) — descripción de los 8 agentes, su rol y consultas; Breidy como orquestador.
- [`mcp.md`](Backend/docs/mcp.md) — servidor MCP propio, autenticación, herramientas y límites.
- [`governance-ley-8968.md`](Backend/docs/governance-ley-8968.md) — principio de consentimiento, versionado de términos, flujo de baja y auditoría.
- [`erp-adaptable.md`](Backend/docs/erp-adaptable.md) — módulos ERP adaptables, API, configuración y seguridad.

---

## Seguridad y cumplimiento

- Autenticación JWT con roles (`admin`, `analista`, `vendedor`).
- Aislamiento multi-tenant mediante RLS y `organizacion_id` en cada consulta.
- Validación estricta de entrada con Joi.
- Rate limiting y cabeceras de seguridad con Helmet.
- Gestión de secretos con `.env` y GitHub Secrets.
- Cumplimiento con la **Ley N.º 8968 de Costa Rica**: consentimiento informado, versionado de términos, flujo de baja con anonimización y registro de auditoría inmutable.

---

> **Nota:** MITIS es una herramienta de apoyo operativo. No sustituye al contador ni emite estados financieros legales. Las respuestas de IA deben revisarse antes de decisiones relevantes.
