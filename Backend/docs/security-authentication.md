# Seguridad, autenticación y controles de navegador en MITIS

> Aplica estas recomendaciones dentro de la arquitectura actual de MITIS: **React 18 + Vite** (frontend), **Node.js + Express** (API), **PostgreSQL + Sequelize** (datos, RLS), **JWT propio** (autenticación) y **Helmet / express-rate-limit / Joi** (protección perimetral). Cada sección incluye ejemplos de código adaptados al repositorio.

---

## 1. Modelo de amenaza y decisiones de arquitectura

MITIS es una aplicación web de primera parte (first-party) multi-tenant donde cada organización opera en silencio mediante `organizacion_id` + RLS en PostgreSQL. El token JWT actual viaja en `Authorization: Bearer` y se almacena en `sessionStorage`, lo que lo expone a XSS y no permite invalidación server-side. La hoja de ruta de seguridad prioriza:

1. Reducir la superficie de ataque XSS moviendo la sesión a cookies opacas `HttpOnly`.
2. Mantener la autorización RBAC + RLS como doble verificación.
3. Endurecer CORS, CSP y rate limiting según el perfil de riesgo de una PYME con datos financieros y personales (Ley 8968).

---

## 2. Diseño de autenticación

### 2.1. Del JWT accesible en JavaScript a una sesión server-managed

El backend actual firma JWT con `jsonwebtoken` y el frontend los guarda en `sessionStorage` (`mitis.token`). Esto presenta tres problemas concretos en MITIS:

- **XSS**: cualquier script inyectado puede leer `sessionStorage` y exfiltrar el token.
- **No revocación**: un token robado es válido hasta su `exp` (8 h), sin posibilidad de invalidación.
- **No rotación**: no hay refresh tokens ni regeneración de sesión tras cambios de privilegios.

**Recomendación para MITIS:**

Mantén el JWT como mecanismo interno de corta duración (access token de 15–30 min) pero entrega un **identificador de sesión opaco** al navegador mediante cookie `HttpOnly` + `Secure` + `SameSite=Strict`. El flujo queda:

```
Login (POST /auth/login)
  └─> Backend valida credenciales con bcryptjs
  └─> Crea fila en tabla sesiones (id_opaco, user_id, organizacion_id, rol, expires_at, ip_hash, user_agent_hash)
  └─> Emite cookie __Host-mitis-session=<id_opaco> (HttpOnly, Secure, SameSite=Strict, Path=/, Max-Age=...)
  └─> Emite access token JWT de corta vida (opcionalmente en body, NO en cookie)
  └─> Frontend usa access token en memoria (React Context) y renueva vía /auth/refresh
```

> Si no se prioriza la migración inmediata a cookies opacas, como mínimo mueve el almacenamiento de `sessionStorage` a `httpOnly` con un JWT de corta duración y añade un endpoint de refresh con rotación.

**Ejemplo de cookie en Express (auth.routes.js):**

```javascript
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 h, coherente con .env

res.cookie('__Host-mitis-session', sessionOpaqueId, {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'strict',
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

El rate limiter global actual (`100/15 min`) no protege suficientemente los endpoints de autenticación.

**Ejemplo de limiter específico para auth:**

```javascript
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // 5 intentos por ventana
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Intente más tarde.' },
});

app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/forgot-password', authLimiter);
```

- Aplica límites más estrictos a login, recuperación de contraseña y endpoints que generan reportes costosos.
- Considera rate limiting por `organizacion_id` para endpoints que consumen IA o generan PDFs, evitando abuso de un tenant contra los recursos compartidos.

---

## 3. Autorización y límites de datos

### 3.1. RBAC + RLS como doble verificación

MITIS ya tiene RBAC en Express (`middlewares/rbac.js`) y RLS en PostgreSQL. Esto es correcto: **la autorización debe fallar cerrada en ambas capas**.

Reglas concretas:

- El `verifyJWT` actual extrae `organizacion_id` y `rol`. Cada controlador debe usar ese `organizacion_id` en el `WHERE` de Sequelize o en la query SQL.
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

El `validate` actual solo revisa `req.body` y usa `abortEarly: false`. Añade validación de `query` y `params`, y usa `stripUnknown: true` en producción con schemas explícitos.

**Ejemplo de schema reforzado:**

```javascript
const Joi = require('joi');

const uuid = Joi.string().uuid().required();

const listarVentasSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  desde: Joi.date().iso().optional(),
  hasta: Joi.date().iso().optional(),
});

const crearVentaSchema = Joi.object({
  producto_id: uuid,
  cantidad: Joi.number().integer().positive().required(),
  precio_unitario: Joi.number().positive().precision(2).required(),
  cliente_nombre: Joi.string().max(200).allow(null),
}).unknown(false); // rechaza campos no esperados
```

### 3.4. Mínimo privilegio en respuestas

- No incluyas `password_hash` ni tokens en respuestas JSON, ni siquiera en errores de desarrollo.
- El `errorHandler` actual ya oculta detalles en producción; mantén esa práctica.
- Redacta datos personales (nombre, correo, cédula) de logs y trazas de error antes de persistirlos o enviarlos a servicios externos (IA, n8n, etc.).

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

### 4.4. CORS

El backend actual usa `app.use(cors())` sin restricciones. Esto permite que cualquier sitio web consuma la API con credenciales si decides usar cookies.

**Configuración recomendada para MITIS:**

```javascript
const allowedOrigins = [
  'http://localhost:5173',
  'https://app.mitis.cr',
  'https://admin.mitis.cr',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Origen no permitido'));
  },
  credentials: true, // solo si usas cookies de sesión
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

MITIS integra agentes de IA (Groq/OpenRouter), n8n, BCCR y Hacienda. Aplica estas reglas:

1. **Inventario**: mantén un registro de cada script/SDK externo, su propósito y datos enviados.
2. **Consentimiento (Ley 8968)**: cualquier script de analytics o tracking no esencial debe estar bloqueado hasta que el usuario otorgue consentimiento informado. El `ConsentContext` del frontend debe bloquear la carga del script, no solo ocultar la UI.
3. **Integridad de subrecursos**: si cargas scripts CDN estables, usa `integrity` (SRI):
   ```html
   <script src="https://cdn.example.com/lib.js"
           integrity="sha384-..."
           crossorigin="anonymous"></script>
   ```
4. **Preferencia por primer party**: cuando sea posible, evita cargar SDKs completos de terceros si una integración vía webhook/API propio (como con n8n) satisface el requerimiento.

---

## 7. Validación de seguridad

### 7.1. Inspección de cabeceras y cookies

En staging, verifica:

```bash
curl -I -s -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: Bearer $TOKEN" \
  https://staging.mitis.cr/api/v1/auth/me
```

Confirma que las cookies lleven `Secure`, `HttpOnly`, `SameSite=Strict` y el prefijo `__Host-` donde aplique.

### 7.2. Casos de prueba obligatorios

Implementa tests (Jest/Supertest en backend; Vitest/Testing Library en frontend) para:

- Acceso sin token → `401`.
- Token expirado o manipulado → `401`.
- Token de usuario A consultando recurso de usuario B (mismo rol, distinta `organizacion_id`) → `404` (no `403` que revele existencia).
- Query params maliciosos (`id=1 OR 1=1`, UUID inválido) → `400`.
- CSRF sin token en cookie de sesión → `403`.
- Rate limiting después de 5 logins fallidos → `429`.
- RLS directo en PostgreSQL: conexión con rol `authenticated` intentando leer filas de otra organización → 0 filas.

### 7.3. Dependencias y SBOM

- Ejecuta `npm audit` periódicamente en `Backend/` y `Frontend/`.
- Usa `npm audit fix` o actualizaciones controladas; verifica compatibilidad con Sequelize, React y Vite.
- Mantén un `package-lock.json` o `npm-shrinkwrap.json` versionado para reproducibilidad.

### 7.4. Escaneo controlado

- Si usas DAST, ejecútalo solo en entornos propios o con autorización explícita.
- Los resultados del escáner son evidencia para investigar, no prueba de vulnerabilidad por sí solos.

---

## 8. Resumen de acciones inmediatas para MITIS

| Prioridad | Acción | Archivos afectados |
|-----------|--------|-------------------|
| Alta | Reemplazar `sessionStorage` del token por cookie `HttpOnly` + sesión opaca en PostgreSQL. | `auth.routes.js`, `AuthContext.jsx`, `sessionStorage.js`, schema SQL |
| Alta | Endurecer CORS con lista blanca de orígenes y `credentials: true` controlado. | `server.js` |
| Alta | Rate limiting específico en login y recuperación de contraseña. | `server.js`, `auth.routes.js` |
| Media | Configurar CSP explícita en Helmet y validar en staging. | `server.js` |
| Media | Añadir validación Joi a `query` y `params` en rutas críticas. | `*.routes.js`, `validate.js` |
| Media | Implementar rotación de sesión y logout server-side. | `auth.routes.js`, schema SQL |
| Baja | Añadir nonces/hashes a CSP si se incorporan scripts de terceros. | `server.js`, `index.html` |
| Baja | Auditar dependencias y mantener SBOM. | `package.json`, CI/CD |

---

> **Nota final**: MITIS maneja datos de ventas, productos e información personal sujeta a la Ley N.º 8968 de Costa Rica. La seguridad de autenticación y sesión es la base para cumplir los principios de gobernanza documentados en `governance-ley-8968.md`. Cualquier cambio en el manejo de sesiones debe revisarse contra ese flujo de consentimiento, baja y anonimización.
