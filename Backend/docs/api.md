# Documentación de la API

Base URL: `http://localhost:3000/api/v1`
Autenticación del navegador: cookie opaca `HttpOnly`; `Authorization: Bearer <JWT>` se conserva para clientes de API compatibles.
Formato de intercambio: `application/json`.  
Multi-tenant: el `organizacion_id` se obtiene del token; no se envía en el body salvo indicación expresa.

---

## Convenciones comunes

| Estado | Significado |
|--------|-------------|
| `200 OK` | Solicitud exitosa. |
| `201 Created` | Recurso creado exitosamente. |
| `400 Bad Request` | Datos de entrada inválidos. |
| `401 Unauthorized` | Token ausente, inválido o expirado. |
| `403 Forbidden` | Rol sin permisos para la operación. |
| `404 Not Found` | Recurso no existe en el tenant actual. |
| `500 Internal Server Error` | Error interno del servidor. |

Respuesta de error estándar:

```json
{
  "mensaje": "Descripción del error",
  "detalle": "Información adicional cuando aplica"
}
```

---

## 1. Autenticación

### `POST /auth/register`

Crea una organización y su cuenta administradora. Es obligatorio aceptar los términos y la política de privacidad. Las preferencias de IA e informe mensual son opcionales.

**Body:**

```json
{
  "email": "usuario@empresa.com",
  "password": "contraseñaSegura123",
  "organization": "Comercio S.A.",
  "taxId": "3-101-123456",
  "termsAccepted": true,
  "privacyAccepted": true,
  "aiRecommendations": false,
  "monthlyReport": false,
  "turnstileToken": "0.XXXXXXXXXXXXXXX"
}
```

**Verificación anti-bot:** cuando `TURNSTILE_SECRET_KEY` está configurado en el servidor, `turnstileToken` es obligatorio y se valida contra Cloudflare Turnstile antes de crear la cuenta. El frontend obtiene el token con `TurnstileWidget` (`VITE_TURNSTILE_SITE_KEY`). El mismo campo aplica a `POST /auth/oauth/google/register`.

**Respuesta `201 Created`:** devuelve `ok: true` y los datos públicos de la cuenta.

**Errores:** `400` para datos inválidos o token Turnstile ausente, `403` si Cloudflare rechaza el token, `409` si el correo o la identificación legal ya están registrados y `503` si Turnstile no está configurado en producción o no se pudo contactar a Cloudflare.

### `POST /auth/login`

Inicia sesión y devuelve un token JWT.

**Body:**

```json
{
  "email": "usuario@empresa.com",
  "password": "contraseñaSegura123"
}
```

**Respuesta `200 OK`:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "usuario@empresa.com",
    "rol": "admin",
    "organizacion_id": "org-uuid-1234"
  }
}
```

**Roles:** Público.

#### Ejemplo curl

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"usuario@empresa.com","password":"contraseñaSegura123"}'
```

### `POST /auth/refresh`

Rota el refresh token guardado en la cookie HttpOnly y devuelve un nuevo access token. La cookie anterior queda revocada; su reutilización revoca toda la familia.

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -b cookies.txt -c cookies.txt
```

Envía el access token devuelto por login o refresh como `Authorization: Bearer <token>` a `GET /auth/me`. Para cerrar sesión, llama `POST /auth/logout` con ese header y la cookie jar:

```bash
curl http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer <access-token>"

curl -X POST http://localhost:3000/api/v1/auth/logout \
  -H "Authorization: Bearer <access-token>" \
  -b cookies.txt -c cookies.txt
```

---

## 2. Productos

### `GET /productos`

Lista los productos de la organización.

**Headers:** `Authorization: Bearer <token>`

**Query opcional:** `?nombre=busqueda`

**Respuesta `200 OK`:**

```json
[
  {
    "id": "prod-uuid-001",
    "nombre": "Laptop Pro",
    "precio_unitario": 1200.00,
    "costo_unitario": 900.00,
    "organizacion_id": "org-uuid-1234",
    "creado_en": "2026-01-10T08:30:00Z",
    "actualizado_en": "2026-01-10T08:30:00Z"
  }
]
```

**Roles:** `admin`, `analista`, `vendedor`.

#### Ejemplo curl

```bash
curl http://localhost:3000/api/v1/productos \
  -H "Authorization: Bearer $TOKEN"
```

---

### `GET /productos/:id`

Obtiene un producto por ID dentro del tenant.

**Respuesta `200 OK`:**

```json
{
  "id": "prod-uuid-001",
  "nombre": "Laptop Pro",
  "precio_unitario": 1200.00,
  "costo_unitario": 900.00,
  "organizacion_id": "org-uuid-1234",
  "creado_en": "2026-01-10T08:30:00Z",
  "actualizado_en": "2026-01-10T08:30:00Z"
}
```

**Roles:** `admin`, `analista`, `vendedor`.

#### Ejemplo curl

```bash
curl http://localhost:3000/api/v1/productos/prod-uuid-001 \
  -H "Authorization: Bearer $TOKEN"
```

---

### `POST /productos`

Crea un nuevo producto.

**Body:**

```json
{
  "nombre": "Monitor 27\"",
  "precio_unitario": 350.00,
  "costo_unitario": 250.00
}
```

**Respuesta `201 Created`:**

```json
{
  "id": "prod-uuid-002",
  "nombre": "Monitor 27\"",
  "precio_unitario": 350.00,
  "costo_unitario": 250.00,
  "organizacion_id": "org-uuid-1234",
  "creado_en": "2026-11-27T10:00:00Z",
  "actualizado_en": "2026-11-27T10:00:00Z"
}
```

**Roles:** `admin`.

#### Ejemplo curl

```bash
curl -X POST http://localhost:3000/api/v1/productos \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Monitor 27\"","precio_unitario":350,"costo_unitario":250}'
```

---

### `PUT /productos/:id`

Actualiza un producto existente.

**Body:**

```json
{
  "nombre": "Monitor 27\" Full HD",
  "precio_unitario": 375.00
}
```

**Respuesta `200 OK`:** devuelve el producto actualizado.

**Roles:** `admin`.

#### Ejemplo curl

```bash
curl -X PUT http://localhost:3000/api/v1/productos/prod-uuid-002 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Monitor 27\" Full HD","precio_unitario":375}'
```

---

### `DELETE /productos/:id`

Elimina un producto del tenant.

**Respuesta `204 No Content`** (sin body).

**Roles:** `admin`.

#### Ejemplo curl

```bash
curl -X DELETE http://localhost:3000/api/v1/productos/prod-uuid-002 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 3. Ventas

### `GET /ventas`

Lista las ventas de la organización con filtros opcionales.

**Query opcional:**

| Parámetro | Tipo   | Descripción |
|-----------|--------|-------------|
| `desde`   | date   | Fecha inicial (YYYY-MM-DD). |
| `hasta`   | date   | Fecha final (YYYY-MM-DD). |
| `producto_id` | uuid | Filtrar por producto. |

**Respuesta `200 OK`:**

```json
[
  {
    "id": "venta-uuid-001",
    "producto_id": "prod-uuid-001",
    "producto_nombre": "Laptop Pro",
    "usuario_id": "user-uuid-001",
    "fecha": "2026-11-20",
    "cantidad": 2,
    "precio_total": 2400.00,
    "origen": "manual",
    "organizacion_id": "org-uuid-1234",
    "creado_en": "2026-11-20T14:00:00Z"
  }
]
```

**Roles:** `admin`, `analista`, `vendedor`.

#### Ejemplo curl

```bash
curl "http://localhost:3000/api/v1/ventas?desde=2026-11-01&hasta=2026-11-30" \
  -H "Authorization: Bearer $TOKEN"
```


### `POST /ventas`

Registra una nueva venta.

**Body:**

```json
{
  "producto_id": "prod-uuid-001",
  "fecha": "2026-11-27",
  "cantidad": 3,
  "precio_total": 3600.00,
  "origen": "manual"
}
```

**Respuesta `201 Created`:**

```json
{
  "id": "venta-uuid-002",
  "producto_id": "prod-uuid-001",
  "usuario_id": "user-uuid-001",
  "fecha": "2026-11-27",
  "cantidad": 3,
  "precio_total": 3600.00,
  "origen": "manual",
  "organizacion_id": "org-uuid-1234",
  "creado_en": "2026-11-27T10:15:00Z"
}
```

**Roles:** `admin`, `vendedor`.

#### Ejemplo curl

```bash
curl -X POST http://localhost:3000/api/v1/ventas \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"producto_id":"prod-uuid-001","fecha":"2026-11-27","cantidad":3,"precio_total":3600,"origen":"manual"}'
```

---

### `GET /ventas/:id`

Obtiene el detalle de una venta.

**Respuesta `200 OK`:** objeto venta.

**Roles:** `admin`, `analista`, `vendedor`.

#### Ejemplo curl

```bash
curl http://localhost:3000/api/v1/ventas/venta-uuid-002 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 4. Consultas al asistente (Breidy)

### `POST /consultas`

Envía una pregunta al asistente determinista y devuelve la respuesta procesada sobre los datos del tenant.

**Body:**

```json
{
  "pregunta": "¿Cuál fue el producto más vendido en noviembre?"
}
```

**Respuesta `200 OK`:**

```json
{
  "respuesta": "El producto más vendido en noviembre fue Laptop Pro con 15 unidades.",
  "fuente": "ventas",
  "confianza": "alta"
}
```

**Roles:** `admin`, `analista`.

#### Ejemplo curl

```bash
curl -X POST http://localhost:3000/api/v1/consultas \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"pregunta":"¿Cuál fue el producto más vendido en noviembre?"}'
```

---

## 5. Consentimientos (Ley 8968)

### `GET /consentimientos/mios`

Devuelve únicamente las preferencias del usuario autenticado.

**Respuesta `200 OK`:**

```json
{
  "ai_recommendations": false,
  "monthly_report": false
}
```

### `PUT /consentimientos/mios`

Guarda o revoca los consentimientos de IA y de informe mensual del usuario
autenticado. Los cambios se registran en la tabla de consentimientos; no se
acepta un `usuario_id` enviado por el cliente.

**Body:**

```json
{
  "ai_recommendations": true,
  "monthly_report": false
}
```

`ai_recommendations: true` permite que Kimi reciba agregados mínimos de ventas
para redactar respuestas. Si no está activo, los agentes no llaman al proveedor
externo y devuelven sus resultados deterministas disponibles.

### `POST /consentimientos`

Registra el otorgamiento o rechazo de consentimiento informado.

**Body:**

```json
{
  "usuario_id": "user-uuid-001",
  "finalidad": "Análisis de ventas",
  "version_terminos": "v1.2.0",
  "otorgado": true
}
```

**Respuesta `201 Created`:**

```json
{
  "id": "cons-uuid-001",
  "organizacion_id": "org-uuid-1234",
  "usuario_id": "user-uuid-001",
  "finalidad": "Análisis de ventas",
  "version_terminos": "v1.2.0",
  "otorgado": true,
  "fecha_otorgamiento": "2026-11-27T10:30:00Z",
  "anonimizado": false
}
```

**Roles:** `admin`.

#### Ejemplo curl

```bash
curl -X POST http://localhost:3000/api/v1/consentimientos \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"usuario_id":"user-uuid-001","finalidad":"Análisis de ventas","version_terminos":"v1.2.0","otorgado":true}'
```

---

### `POST /consentimientos/:id/revocar`

Revoca un consentimiento previamente otorgado.

**Respuesta `200 OK`:**

```json
{
  "id": "cons-uuid-001",
  "otorgado": false,
  "fecha_revocacion": "2026-11-27T11:00:00Z"
}
```

**Roles:** `admin`.

#### Ejemplo curl

```bash
curl -X POST http://localhost:3000/api/v1/consentimientos/cons-uuid-001/revocar \
  -H "Authorization: Bearer $TOKEN"
```

---

## 6. Auditoría

### `GET /auditoria`

Consulta el registro de auditoría de la organización.

**Query opcional:**

| Parámetro | Tipo   | Descripción |
|-----------|--------|-------------|
| `accion`  | string | Ej: `CREATE`, `READ`, `UPDATE`, `DELETE`. |
| `entidad` | string | Ej: `ventas`, `productos`, `consentimientos`. |
| `desde`   | date   | Fecha inicial. |
| `hasta`   | date   | Fecha final. |

**Respuesta `200 OK`:**

```json
[
  {
    "id": "aud-uuid-001",
    "organizacion_id": "org-uuid-1234",
    "usuario_id": "user-uuid-001",
    "accion": "CREATE",
    "entidad": "ventas",
    "entidad_id": "venta-uuid-002",
    "detalle": { "cantidad": 3, "precio_total": 3600 },
    "creado_en": "2026-11-27T10:15:00Z"
  }
]
```

**Roles:** `admin`, `analista`.

#### Ejemplo curl

```bash
curl "http://localhost:3000/api/v1/auditoria?accion=CREATE&entidad=ventas" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Notas de implementación

- Todos los endpoints protegidos aplican `verifyJWT` y `rbac` según el rol.
- La validación de entrada se realiza con **Joi** en los middlewares de `validate`.
- El aislamiento multi-tenant se garantiza mediante **RLS** en PostgreSQL y el uso de `organizacion_id` extraído del JWT.
- Las operaciones sobre datos personales quedan sujetas al consentimiento registrado bajo la Ley 8968.

## 7. Consultas de Hacienda

Las consultas usan la API pública `https://api.hacienda.go.cr`. Requieren autenticación MITIS y están disponibles para los roles `admin`, `analista`, `vendedor` y `auditor`. El backend valida los parámetros y devuelve la respuesta JSON de Hacienda; si el servicio externo no está disponible, responde con error HTTP.

| Método y ruta | Parámetros | Endpoint de Hacienda |
|---|---|---|
| `GET /hacienda/contribuyentes?identificacion=3101123456` | Identificación (se permiten guiones; el backend los elimina). | `/fe/ae?identificacion=…` |
| `GET /hacienda/tipo-cambio/dolar` | Ninguno. | `/indicadores/tc/dolar` |
| `GET /hacienda/tipo-cambio/dolar/historico?d=2026-01-01&h=2026-01-07` | `d` y `h` en formato `YYYY-MM-DD`; `d` debe ser anterior o igual a `h`. | `/indicadores/tc/dolar/historico` |
| `GET /hacienda/tipo-cambio/euro` | Ninguno. | `/indicadores/tc/euro` |
| `GET /hacienda/exoneraciones?autorizacion=AL-00460853-20` | Autorización en formato `AL-XXXXXXXX-XX`. | `/fe/ex` |
| `GET /hacienda/cabys?q=jugo%20de%20tomate&top=2` | `q` (descripción) o `codigo` (13 dígitos); exactamente uno. `top` opcional (1–20) aplica a búsquedas por descripción. | `/fe/cabys` |
| `GET /hacienda/divisas?base=USD` | Código ISO 4217 de tres letras; `USD` por defecto. `refresh=true` solicita una actualización sin usar la caché reciente. | ExchangeRate-API pública |

Ejemplo:

```bash
curl "http://localhost:3000/api/v1/hacienda/tipo-cambio/dolar" \
  -H "Authorization: Bearer $TOKEN"
```

La interfaz `/integraciones` conserva las consultas de Hacienda e incluye calculadora y conversor de más de 160 monedas. Las conversiones usan cotizaciones indicativas globales de ExchangeRate-API; no sustituyen los tipos oficiales del BCCR o Hacienda. El backend mantiene las tasas una hora y puede devolver la última cotización guardada por hasta 24 horas si el proveedor no responde.

## 8. Métricas operativas

Todas las métricas se filtran por la organización de la sesión autenticada.
El resumen y los canales corresponden al mes actual hasta hoy; el panel evita
mostrar márgenes cuando hay ventas sin costo registrado. La tendencia cubre los
últimos seis meses.

| Método y ruta | Respuesta |
|---|---|
| `GET /metrics/summary` | Ingresos, cantidad de ventas, ticket promedio, producto principal, margen bruto cuando es verificable y comparación con el mismo periodo del mes anterior. |
| `GET /metrics/trend` | Serie mensual de ingresos y margen verificable. |
| `GET /metrics/channel-share` | Participación de ingresos por canal durante el mes actual. |

**Roles:** `admin`, `analista`, `vendedor`, `auditor`.

## 9. Resumen administrativo

### `GET /admin/summary`

Devuelve métricas actuales desde PostgreSQL. Las empresas se cuentan una vez y solo si tienen una cuenta administradora asociada; los demás indicadores corresponden a la organización del usuario autenticado. No incluye organizaciones de prueba sin registro de administrador.

**Roles:** `admin`.

**Respuesta `200 OK`:**

```json
{
  "registeredCompanies": 2,
  "breidyCalls": 4,
  "csvLoads": 3,
  "activeAutomations": 1,
  "totalAutomations": 2
}
```

## 10. Google Workspace

La conexión de Workspace es independiente del inicio de sesión con Google de Supabase.
El usuario debe tener una sesión MITIS activa para iniciar la vinculación; el
`userId` se obtiene de esa sesión y no se acepta desde el cliente. Aplica la
migración `20261211194753_google_workspace_tokens.sql` y configura en
`Backend/.env`:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_WORKSPACE_REDIRECT_URI=http://localhost:3000/api/v1/google/oauth/callback
TOKEN_ENCRYPTION_KEY=<64 caracteres hexadecimales>
```

Genera la clave de cifrado una sola vez con
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
Guárdala en un gestor de secretos; perderla impide descifrar las vinculaciones
existentes. Los access tokens y refresh tokens se cifran con AES-256-GCM en el
esquema privado `mitis_private`, que no está expuesto por la Data API.

Abre `GET /api/v1/google/oauth/connect` en el navegador autenticado. Al aceptar
los permisos de Google, el callback persiste los tokens y devuelve al usuario a
la pantalla de integraciones. Si la autorización se revoca, los endpoints
responden `401 GOOGLE_AUTH_REVOKED`; si no hay cuenta vinculada, responden
`409 GOOGLE_ACCOUNT_NOT_CONNECTED`.

### Agregar filas a Sheets

**`POST /google/automation/sheets/append`**

```bash
curl -X POST http://localhost:3000/api/v1/google/automation/sheets/append \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"spreadsheetId":"ID_DE_LA_HOJA","range":"Movimientos!A:C","values":[["2026-12-11","Pago de servicio",12500]]}'
```

### Enviar correo con Gmail

**`POST /google/automation/gmail/send`**

```bash
curl -X POST http://localhost:3000/api/v1/google/automation/gmail/send \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to":"proveedor@example.com","subject":"Recordatorio de pago","text":"El pago vence el 20 de diciembre."}'
```

Para comprobar la renovación automática, usa la integración después de que
expire el access token. El cliente OAuth renueva la sesión usando el refresh
token y persiste el nuevo access token cifrado. En Supabase SQL Editor se puede
verificar que cambió la fecha de expiración sin mostrar los tokens:

```sql
SELECT user_id, access_token_expires_at, updated_at
FROM mitis_private.google_workspace_tokens;
```

La implementación solo usa APIs de Google Workspace y no configura facturación
de Google Cloud. Los límites de cuota y los requisitos de consentimiento de
OAuth de Google siguen aplicando.

