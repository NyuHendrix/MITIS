# Seguridad, autenticación y controles de navegador en MITIS

> Aplica estas recomendaciones dentro de la arquitectura actual de MITIS: **React 18 + Vite** (frontend), **Node.js + Express** (API), **PostgreSQL con `pg`** (datos, RLS), **JWT propio** (autenticación) y **Helmet / express-rate-limit / Joi** (protección perimetral). Cada sección incluye ejemplos de código adaptados al repositorio.

---

## 1. Modelo de amenaza y decisiones de arquitectura

MITIS es una aplicación multi-tenant donde cada organización se limita mediante `organizacion_id` + RLS en PostgreSQL. El navegador usa una cookie opaca `HttpOnly`; `sessionStorage` conserva solamente una copia no autoritativa del perfil para pintar la interfaz. La sesión se puede revocar en PostgreSQL y el backend consulta el rol vigente del usuario al validar cada petición.

1. Reducir la superficie de ataque XSS moviendo la sesión a cookies opacas `HttpOnly`.
2. Mantener la autorización RBAC + RLS como doble verificación.
3. Endurecer CORS, CSP y rate limiting según el perfil de riesgo de una PYME con datos financieros y personales (Ley 8968).

---

## 2. Diseño de autenticación

### 2.1. Sesión server-managed

El backend firma un JWT de transición, pero el navegador autentica las peticiones con el identificador opaco guardado en `sesiones_activas`. El identificador no se guarda en JavaScript:

```
Login (POST /auth/login)
  └─> Backend valida credenciales con bcryptjs
  └─> Crea la sesión activa en PostgreSQL
  └─> Emite una cookie HttpOnly; Secure y SameSite=None en producción HTTPS
  └─> El frontend consulta /auth/me para hidratar el perfil y el rol vigente
  └─> Otras pestañas reciben una señal sin datos de usuario y vuelven a consultar /auth/me
```

El estado local del perfil no autoriza peticiones. El frontend revalida la sesión al recuperar el foco o la visibilidad y notifica cambios entre pestañas; el backend sigue siendo la fuente de verdad.

**Ejemplo de cookie en Express (auth.routes.js):**

```javascript
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 h, coherente con .env

res.cookie('__Host-mitis-session', sessionOpaqueId, {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  path: '/',
});
```

La cookie no define `maxAge` ni `expires`, por lo que es una cookie de sesión del
navegador. El cierre explícito invalida la fila en `sesiones_activas` y elimina la
cookie; la expiración del servidor sigue limitando cada sesión a ocho horas. La
restauración de sesión del navegador puede conservar cookies de sesión en algunos
navegadores, por lo que el vencimiento del servidor se mantiene como límite adicional.

**Restricciones:**
- No uses `Domain` a menos que necesites compartir la cookie entre subdominios de MITIS.
- El prefijo `__Host-` exige `Secure`, `Path=/` y ausencia de atributo `Domain`; úsalo siempre que el entorno de destino sea HTTPS.
- `SameSite=None` requiere HTTPS y CORS con una lista exacta de orígenes de confianza. Si es posible, publica frontend y API bajo el mismo sitio.

### 2.2. Rotación y expiración de sesiones

- Rota el identificador de sesión después de cada login exitoso, cambio de rol/contraseña o recuperación de cuenta.
- Expira la sesión en la tabla `sesiones` (o Redis/PostgreSQL) inmediatamente en logout, timeout o desactivación de cuenta.
- El middleware `verifyJWT` (o su equivalente con sesiones opacas) debe consultar la tabla de sesiones activas; un `id` válido pero revocado debe rechazarse con `401`.

**Ejemplo de tabla en PostgreSQL (extensión del schema actual):**

La definición desplegable vive en
[`supabase/migrations`](../supabase/migrations); la tabla no debe quedar solo en un
script SQL manual.

```sql
CREATE TABLE sesiones_activas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  organizacion_id UUID NOT NULL,
  rol VARCHAR(50) NOT NULL,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_en TIMESTAMPTZ NOT NULL,
  ultima_uso TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_hash TEXT,
  ua_hash TEXT,
  activa BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX idx_sesiones_activas_usuario ON sesiones_activas(usuario_id, activa);
CREATE INDEX idx_sesiones_activas_expira ON sesiones_activas(expira_en) WHERE activa = true;

ALTER TABLE sesiones_activas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE sesiones_activas FROM PUBLIC, anon, authenticated;
```

El flujo JWT de acceso/renovación se añade de forma compatible con la cookie de sesión existente:

- `JWT_SECRET` y `JWT_REFRESH_SECRET` deben ser distintos y tener al menos 32 caracteres; ambos se validan al iniciar el backend.
- La cookie `mitis-refresh` (o `__Host-mitis-refresh` en producción) es HttpOnly, SameSite=Strict y Secure en producción. Su valor nunca se guarda en PostgreSQL: `refresh_tokens` conserva solo el SHA-256, el `user_id`, la familia, la expiración y el estado de revocación.
- `POST /auth/refresh` rota el token dentro de una transacción. Si se presenta de nuevo un token revocado, invalida los tokens de esa familia. La migración aditiva es `supabase/migrations/add_jwt_auth.sql`; no altera `usuarios`.

### 2.3. Hashing de contraseñas

MITIS ya usa `bcryptjs`. Asegúrate de que los parámetros sean apropiados:

```javascript
const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 12; // ajusta según capacidad de servidor; mínimo 10 en 2025

// En registro o cambio de contraseña
const hash = await bcrypt.hash(passwordPlain, SALT_ROUNDS);
```

- Nunca almacenes contraseñas en texto plano ni en formato reversible.
- Si migres a Argon2id en el futuro, hazlo mediante un campo `algoritmo` en `usuarios.password_hash` para permitir re-hash progresivo en el próximo login.

### 2.4. Rate limiting por endpoint crítico

`src/server.js` aplica limitadores por IP (ventana de 15 minutos) antes de montar las rutas. Los routers se exponen en `/api/v1` y en el alias heredado `/api`, por lo que cada límite declara **ambas** rutas; si no, el alias quedaría sin protección.

| Limitador | Rutas | Límite |
| --- | --- | --- |
| `authLimiter` | `POST /api[/v1]/auth/login`, `/auth/register`, `/auth/oauth/google` (cubre `/oauth/google/register`) | 30 intentos; los aciertos no cuentan (`skipSuccessfulRequests`) |
| `recoveryLimiter` | `POST /api[/v1]/auth/forgot-password`, `/auth/reset-password` | 20 solicitudes |
| `sensitiveActionLimiter` | `POST /api[/v1]/auth/profile/password`, `/profile/email`, `/profile/avatar-upload-url` | 15 solicitudes |
| `limiter` (global) | resto de `/api` | 1000 solicitudes |

- La clave del límite es `req.ip`, que depende de `trust proxy`. `TRUST_PROXY` (ver `.env.example`) indica cuántos proxies se confían: 1 salto en producción por defecto y ninguno en desarrollo/test. Confiar en `X-Forwarded-For` sin un proxy delante permite falsificar la IP y eludir el límite; con Cloudflare delante de otro proxy usa `TRUST_PROXY=2`.
- `express-rate-limit` responde `429` con `{ mensaje }` y cabeceras `RateLimit-*`.
- Considera rate limiting por `organizacion_id` para endpoints que consumen IA o generan PDFs, evitando abuso de un tenant contra los recursos compartidos.

### 2.5. Verificación anti-bot con Cloudflare Turnstile

El registro de cuentas (`POST /api/v1/auth/register` y `POST /api/v1/auth/oauth/google/register`) exige un token de Cloudflare Turnstile para frenar la creación masiva de cuentas.

- Backend: `src/middlewares/verifyTurnstile.js` se ejecuta **antes** de `validate(...)` para leer el token sin recortes. Recorta el token, limita su longitud a 4096 caracteres y llama a `siteverify` con `AbortSignal.timeout(5000)`.
- Sin `TURNSTILE_SECRET_KEY`, en desarrollo/test el middleware deja pasar (para no bloquear pruebas locales); en producción **falla cerrado** con `503`.
- Códigos: `400` token ausente o demasiado largo, `403` token rechazado por Cloudflare, `503` Cloudflare inalcanzable o verificación no configurada en producción.
- Frontend: `src/components/auth/TurnstileWidget.jsx` carga el script con `render=explicit`, limpia el widget al desmontar y avisa al formulario cuando el token expira o falla (`RegisterPage` lo reinicia tras cada error porque el token es de un solo uso). Si `VITE_TURNSTILE_SITE_KEY` está vacío el widget no se renderiza.
- Al habilitar Turnstile en producción, añade `https://challenges.cloudflare.com` a `script-src` y `connect-src` de la CSP.

---

## 3. Autorización y límites de datos

### 3.1. RBAC + RLS como doble verificación

MITIS ya tiene RBAC en Express (`middlewares/rbac.js`) y RLS en PostgreSQL. Esto es correcto: **la autorización debe fallar cerrada en ambas capas**.

Reglas concretas:

- `verifyJWT` valida que la sesión esté activa y obtiene `organizacion_id` y rol actuales mediante las tablas `usuarios` y `roles`; no confía en un rol antiguo guardado en la sesión.
- Nunca tomes `organizacion_id` del body o query params para lecturas/escrituras; úsalo exclusivamente del token verificado.
- Las políticas RLS deben seguir vigentes incluso si un desarrollador olvida el filtro en Express; mantenlas como red de seguridad, no como única barrera.

**Ejemplo de query parametrizada obligando `organizacion_id`:**

```javascript
// En ventas.controller.js o similar
const { rows } = await db.query(
  `SELECT * FROM ventas
   WHERE organizacion_id = $1 AND id = $2`,
  [req.usuario.organizacion_id, req.params.id]
);
if (!rows.length) return res.status(404).json({ mensaje: 'No encontrado.' });
```

### 3.2. Prevención de IDOR (Insecure Direct Object Reference)

MITIS maneja ventas, productos, cargas y reportes. Cada recurso pertenece a un tenant:

- Valida que `req.params.id` sea un UUID antes de tocar la base de datos.
- Confirma que el recurso solicitado pertenece a `req.usuario.organizacion_id`.
- No devuelvas listados completos omitiendo el filtro de organización.

### 3.3. Validación de entrada con Joi (endurecimiento)

`src/middlewares/validate.js` acepta un schema suelto (se aplica a `req.body`) o un objeto `{ body, query, params }`, valida con `abortEarly: false` y `stripUnknown: true`, y responde `400` con `{ mensaje, detalles }` sin exponer detalles internos.

Auditoría de las rutas críticas (rutas con `:params` o `query`):

| Ruta | Validación vigente |
|------|--------------------|
| `productos`, `ventas` (incluye `importar-csv`, `asignar-costos`, `cargas/:id`) | Joi para `body`, `query` con `unknown(false)` y `params.id` UUID. |
| `documentos`, `consentimientos`, `agentes`, `hacienda` | `validate({ body, query, params })` con `unknown(false)` en los esquemas. |
| `admin` (`users/:id/role`, `ai/token-requests/:id`, `organizaciones/:id`), `erp` (`modulos/:modulo`, `cron/:codigo`) | Joi para `params` UUID o lista blanca + `body` con `unknown(false)`. |
| `auditoria` | `query` con `unknown(false)`, `limit` acotado a 200 y rango de fechas verificado. |
| `payment` (`orders/:id`) | Joi para `params.id` **y** `verifyJWT` + filtro `organizacion_id`: antes se consultaba por id sin sesión. |
| `metrics`, `erp` (listados), `googleIntegration.callback` | No reciben `params`/`query` de negocio; el callback OAuth valida longitud y tipo de `code`/`state` antes de verificar el `state` firmado. |

Al añadir una ruta nueva con `:id` o filtros, usa `validate({ params: Joi.object({ id: uuid }) })` o un `querySchema` con `.unknown(false)`; el patrón de referencia está en `productos.routes.js` y `ventas.routes.js`.

**Ejemplo de schema reforzado:**

```javascript
const Joi = require('joi');

const uuid = Joi.string().guid().required();

const listarVentasSchema = Joi.object({
  desde: Joi.date().iso(),
  hasta: Joi.date().iso(),
  producto_id: Joi.string().guid(),
}).unknown(false);

const crearVentaSchema = Joi.object({
  producto_id: uuid,
  cantidad: Joi.number().integer().positive().required(),
  precio_total: Joi.number().positive().precision(2).required(),
  origen: Joi.string().valid('csv', 'manual', 'api').required(),
}).unknown(false); // rechaza campos no esperados
```

### 3.4. Mínimo privilegio en respuestas

- No incluyas `password_hash` ni tokens en respuestas JSON, ni siquiera en errores de desarrollo.
- El `errorHandler` actual ya oculta detalles en producción; mantén esa práctica.
- Redacta datos personales (nombre, correo, cédula) de logs y trazas de error antes de persistirlos o enviarlos a servicios externos (IA, etc.).

### 3.5. Aislamiento de usuarios anónimos de Supabase en RLS

Supabase Auth puede emitir sesiones **anónimas** (`is_anonymous: true` en el JWT) para pruebas de invitados. Esas sesiones nunca deben convertirse en cuentas MITIS ni leer datos de negocio.

La migración `supabase/migrations/20261216120000_harden_anonymous_user_isolation.sql` define:

- `mitis_private.is_anonymous_session()`: lee `auth.jwt() ->> 'is_anonymous'` (con respaldo en `request.jwt.claim.is_anonymous`) y trata `true`/`"true"` como sesión anónima.
- `mitis_private.handle_new_user()`: si la sesión es anónima, termina sin crear `profiles`, `companies` ni `organizaciones`.
- `mitis_private.is_current_user`, `is_organization_member` y `has_organization_role`: devuelven `false` para sesiones anónimas, incluso si el `sub` coincide con un administrador real.
- Política `RESTRICTIVE` `deny_anonymous_sessions` en **todas** las tablas de `public` con RLS activo: se suma con `AND` a las políticas permisivas existentes, de modo que una sesión anónima no puede leer ni escribir aunque alguna política permisiva sea demasiado amplia.

Los usuarios permanentes no se ven afectados: la política solo restringe cuando el claim `is_anonymous` es verdadero. La prueba `supabase/tests/role_rls_test.sql` cubre ambos casos (aprovisionamiento bloqueado, helpers en `false`, 0 filas visibles e inserción rechazada con `42501`).

---

## 4. CSRF, XSS, CORS y framing

### 4.1. CSRF

Si migras la sesión a cookie `HttpOnly`, necesitas protección CSRF en todas las mutaciones autenticadas con cookie.

**Opciones para MITIS:**

1. **Double-submit cookie**: el backend emite una cookie `__Host-mitis-csrf` (no HttpOnly) y exige el mismo valor en header `X-CSRF-Token` en POST/PUT/PATCH/DELETE.
2. **Synchronizer token**: guarda un token CSRF en la sesión opaca del servidor y valida que coincida con el header.

Si mantienes JWT exclusivamente en header `Authorization` (sin cookies de sesión), CSRF no aplica a ese mecanismo, pero sí a cualquier cookie que uses para tracking, consentimiento o analytics.

> **Regla**: nunca uses GET para cambios de estado. Los endpoints `GET /api/v1/...` deben ser idempotentes y seguros.

### 4.2. XSS

El frontend de MITIS es React, que escapa por defecto en JSX. Aún así:

- Evita `dangerouslySetInnerHTML` con datos del backend (nombres de clientes, descripciones de productos, respuestas de agentes IA).
- Si los reportes o respuestas de Breidy requieren HTML enriquecido, sanitiza con una librería mantenida (por ejemplo, `DOMPurify` en el frontend y equivalente server-side antes de persistir).
- Nunca uses `innerHTML` directamente en componentes React.

**Ejemplo de sanitización si es necesario:**

```javascript
import DOMPurify from 'dompurify';

// En un componente que recibe HTML del backend o de la IA
const sanitizedHTML = DOMPurify.sanitize(rawHtmlFromAgent);
return <div dangerouslySetInnerHTML={{ __html: sanitizedHTML }} />;
```

### 4.3. CSP (Content Security Policy)

Helmet por defecto añade una CSP permisiva. Para MITIS, configúrala de forma restrictiva:

```javascript
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"], // Tailwind puede necesitarlo en dev; en prod usa nonces
    imgSrc: ["'self'", "data:", "blob:"],
    connectSrc: ["'self'", env.apiUrl], // si usas APIs externas (IA, BCCR)
    fontSrc: ["'self'"],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    upgradeInsecureRequests: [],
  },
}));
```

- En producción, prueba primero en modo `report-only` si hay riesgo de bloquear recursos legítimos.
- Si cargas scripts de terceros (analytics, chat widgets), añádelos explícitamente con nonces o hashes, nunca con `*`.

**CSP del SPA (build de Vite).** La CSP de Helmet solo aplica a las respuestas de la API; el frontend se sirve desde otro origen (Vite en desarrollo, hosting estático en producción). Para cubrir ese hueco, `Frontend/build/csp.js` expone `buildCspDirectives()` y el plugin `createCspPlugin()`, que `vite.config.js` activa con `apply: 'build'` e inyecta en `dist/index.html`:

- `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- `script-src` y `frame-src`: `'self'`, `https://challenges.cloudflare.com` (Turnstile) y `https://*.paypal.com` (SDK de PayPal Sandbox).
- `connect-src`: `'self'`, los orígenes derivados de `VITE_API_URL` / `VITE_PAYMENTS_API_URL`, Supabase (`https` + `wss`, o `https://*.supabase.co` / `wss://*.supabase.co` como reserva) y Turnstile.
- `img-src`: `'self'`, `data:`, `blob:`, Supabase Storage (avatares), `images.unsplash.com` y `picsum.photos`.
- `style-src` conserva `'unsafe-inline'` porque Tailwind y React aplican estilos en línea; `font-src` permite `fonts.gstatic.com`.

No se usan nonces porque el SPA no tiene scripts inline (solo el módulo que emite Vite desde el propio origen) y Turnstile/PayPal se permiten por origen. Si en el futuro se añade un script inline propio, la ruta es generar un nonce por respuesta en el servidor que sirva el HTML y sustituir la meta por una cabecera `Content-Security-Policy`. `frame-ancestors` y `sandbox` **no** funcionan en `<meta>`: deben enviarse como cabecera HTTP desde el hosting del frontend (por ejemplo `frame-ancestors 'none'`). El build de desarrollo (`npm run dev`) no inyecta la política porque el HMR de Vite requiere scripts inline.

### 4.4. CORS

`src/server.js` registra `cors` con lista blanca tomada de `FRONTEND_ORIGIN` (admite varios orígenes separados por coma) y `credentials: true` para la cookie de sesión `HttpOnly`. Las peticiones sin cabecera `Origin` (health checks, server-to-server) pasan; un origen no autorizado se rechaza con `403` y `{ "code": "CORS_ORIGIN_NOT_ALLOWED" }`, en lugar de caer en un `500` genérico.

```javascript
const allowedOrigins = env.frontendOrigin.split(',').map((o) => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error('Origen no permitido');
    error.status = 403;
    error.code = 'CORS_ORIGIN_NOT_ALLOWED';
    return callback(error);
  },
  credentials: true,
  maxAge: 600,
}));
```

- Nunca combines `credentials: true` con wildcard `*` en `Access-Control-Allow-Origin`.
- CORS no es autorización: sigue exigiendo JWT/cookie en cada petición.

### 4.5. Clickjacking

```javascript
app.use(helmet.frameguard({ action: 'deny' }));
// o
app.use(helmet.contentSecurityPolicy({ directives: { frameAncestors: ["'none'"] } }));
```

MITIS no está diseñado para ser embebido en iframes de terceros; deniega el framing por defecto.

---

## 5. Cabeceras de seguridad

Configura Helmet de forma explícita en `server.js` y verifica las cabeceras reales en staging/producción.

```javascript
app.use(helmet({
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  permissionsPolicy: {
    features: {
      camera: ["'none'"],
      microphone: ["'none'"],
      geolocation: ["'none'"],
      payment: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // ajustar si usas recursos cross-origin
}));

app.use(helmet.xContentTypeOptions());
```

**Política de caché por sensibilidad:**

- Respuestas autenticadas (`/api/v1/...`): usa `Cache-Control: private, no-store`.
- Assets estáticos versionados (`/assets/main-abc123.js`): `Cache-Control: public, max-age=31536000, immutable`.
- Reportes PDF firmados: `Cache-Control: private, max-age=300` (vida corta del enlace).

---

## 6. Scripts de terceros y consentimiento

MITIS integra agentes de IA (Groq/OpenRouter), BCCR y Hacienda. Aplica estas reglas:

1. **Inventario**: mantén un registro de cada script/SDK externo, su propósito y datos enviados.
2. **Consentimiento (Ley 8968)**: cualquier script de analytics o tracking no esencial debe estar bloqueado hasta que el usuario otorgue consentimiento informado. El `ConsentContext` del frontend debe bloquear la carga del script, no solo ocultar la UI.
3. **Integridad de subrecursos**: si cargas scripts CDN estables, usa `integrity` (SRI):
   ```html
   <script src="https://cdn.example.com/lib.js"
           integrity="sha384-..."
           crossorigin="anonymous"></script>
   ```
4. **Preferencia por primer party**: cuando sea posible, evita cargar SDKs completos de terceros si una integración vía API propio satisface el requerimiento.

---

## 7. Validación de seguridad

### 7.1. Inspección de cabeceras y cookies

En staging, verifica:

```bash
curl -I -s -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: Bearer $TOKEN" \
  https://staging.mitis.cr/api/v1/auth/me
```

Confirma que las cookies lleven `HttpOnly`, `Secure` en producción, `SameSite=None` al separar frontend/API y el prefijo `__Host-` donde aplique.

### 7.2. Casos de prueba obligatorios

Implementa tests (Jest/Supertest en backend; Vitest/Testing Library en frontend) para:

- Acceso sin token → `401`.
- Token expirado o manipulado → `401`.
- Token de usuario A consultando recurso de usuario B (mismo rol, distinta `organizacion_id`) → `404` (no `403` que revele existencia).
- Query params maliciosos (`id=1 OR 1=1`, UUID inválido) → `400`.
- CSRF sin token en cookie de sesión → `403`.
- Rate limiting al superar los intentos fallidos permitidos por ventana → `429` (`RateLimit-*` presente).
- RLS directo en PostgreSQL: conexión con rol `authenticated` intentando leer filas de otra organización → 0 filas.

### 7.3. Dependencias y SBOM

Ambos paquetes (`Backend/package.json` y `Frontend/package.json`) traen dos scripts:

```powershell
Push-Location Backend
npm run audit   # npm audit --omit=dev --audit-level=high
npm run sbom    # genera sbom.cdx.json (CycloneDX) con las dependencias de producción
Pop-Location
```

`sbom.cdx.json` y `audit-*.json` están en `.gitignore`: son artefactos de evidencia que se generan bajo demanda (o en CI) y se adjuntan al expediente de auditoría, no se versionan.

Estado a la fecha de esta revisión:

- `Backend`: 0 vulnerabilidades en dependencias de producción. Se eliminaron `sequelize`, `sequelize-cli` y `mysql2`, que no se usaban en `src/` (el acceso a datos es con `pg`) y aportaban dos avisos moderados por `uuid` transitivo.
- `Frontend`: 0 vulnerabilidades en dependencias de producción y de desarrollo.
- Los avisos moderados que quedan en `npm audit` completo del backend provienen de `minimatch` transitivo dentro del árbol de herramientas de desarrollo (Jest/ESLint); no se publican en producción y `npm run audit` los excluye con `--omit=dev`.

Recomendaciones:

- Ejecuta `npm run audit` en cada PR y antes de desplegar; usa actualizaciones controladas y verifica compatibilidad con React y Vite.
- Mantén los `package-lock.json` versionados para reproducibilidad.
- El flujo `.github/workflows/security.yml` ejecuta lint, pruebas, `npm run audit` y publica los SBOM como artefactos de la ejecución.

### 7.4. Escaneo controlado

- Si usas DAST, ejecútalo solo en entornos propios o con autorización explícita.
- Los resultados del escáner son evidencia para investigar, no prueba de vulnerabilidad por sí solos.

---

## 8. Resumen de acciones inmediatas para MITIS

| Prioridad | Acción | Estado | Archivos afectados |
|-----------|--------|--------|-------------------|
| Alta | Reemplazar `sessionStorage` del token por cookie `HttpOnly` + sesión opaca en PostgreSQL. | Implementado (`sesiones_activas` + `verifyJWT.resolveSession`). | `auth.routes.js`, `verifyJWT.js`, `AuthContext.jsx` |
| Alta | Endurecer CORS con lista blanca de orígenes y `credentials: true` controlado. | Implementado (§4.4). | `server.js` |
| Alta | Rate limiting específico en login, registro, recuperación y cambios de cuenta. | Implementado (§2.4), en `/api/v1` y en el alias `/api`. | `server.js` |
| Alta | Verificación anti-bot en el registro y RLS que aísla sesiones anónimas. | Implementado (§2.5 y migración `20261216120000`). | `verifyTurnstile.js`, `auth.routes.js`, `supabase/migrations` |
| Media | Configurar CSP explícita en Helmet y validar en staging. | Implementado (incluye `challenges.cloudflare.com` en `scriptSrc`, `connectSrc` y `frameSrc`). | `server.js` |
| Media | Añadir validación Joi a `query` y `params` en rutas críticas. | Implementado (§3.3): rutas auditadas y `GET /orders/:id` añade además `verifyJWT` + filtro por organización. | `*.routes.js`, `validate.js`, `payment.routes.js` |
| Media | Implementar rotación de sesión y logout server-side. | Parcial: `POST /auth/logout` invalida la sesión opaca y los cambios de contraseña cierran las demás sesiones. | `auth.routes.js`, schema SQL |
| Baja | Añadir nonces/hashes a CSP si se incorporan scripts de terceros. | Implementado sin nonces (§4.3): meta CSP en el build del SPA con Turnstile y PayPal por origen; los nonces quedan reservados para scripts inline propios. | `Frontend/build/csp.js`, `Frontend/vite.config.js` |
| Baja | Auditar dependencias y mantener SBOM. | Implementado (§7.3): `npm run audit` y `npm run sbom` en ambos paquetes, 0 vulnerabilidades de producción y CI en `.github/workflows/security.yml`. | `package.json`, CI/CD |

---

> **Nota final**: MITIS maneja datos de ventas, productos e información personal sujeta a la Ley N.º 8968 de Costa Rica. La seguridad de autenticación y sesión es la base para cumplir los principios de gobernanza documentados en `governance-ley-8968.md`. Cualquier cambio en el manejo de sesiones debe revisarse contra ese flujo de consentimiento, baja y anonimización.
