# Automatizaciones con n8n

## Reportes programados por CRON

El trabajo `mitis-reportes-programados` se ejecuta diariamente a las 08:00 UTC. Dentro de esa ejecución:

- `reportes_15_dias` se ejecuta cada 15 días desde el 1 de enero de 2026.
- `reportes_fin_mes` se ejecuta únicamente en el último día natural de cada mes.

La configuración y el historial quedan en `erp_cron_configuracion` y `erp_cron_ejecuciones`. Los administradores pueden activar o desactivar ambos trabajos desde `/erp` o mediante `GET/PUT /api/v1/erp/cron`.

La entrega por Gmail mediante Google Cloud sigue como integración futura. Las variables `GOOGLE_GMAIL_*` deben mantenerse fuera del repositorio y cargarse únicamente por entorno seguro.

Los workflows de n8n extienden las capacidades del backend sin modificar su código. Se comunican mediante webhooks protegidos y operan sobre PostgreSQL con el mismo aislamiento por `organizacion_id`.

Base de webhooks: `${N8N_WEBHOOK_URL}`  
Autenticación opcional: header `X-API-Key` cuando `N8N_API_KEY` está configurado.

---

## Workflow 1: Ingesta de ventas desde CSV

**Propósito:** Recibir un archivo CSV de ventas, transformarlo, validarlo e insertar los registros en la tabla `ventas`.

### Disparador

- **Tipo:** Webhook `POST /ingesta-ventas`
- **Origen:** Backend, frontend o sistema externo autorizado.
- **Payload:** JSON con `organizacion_id`, `usuario_id` y el contenido o URL del CSV.

### Pasos

1. **Webhook** — escucha la petición entrante.
2. **CSV a JSON** — convierte el archivo CSV en un arreglo de objetos.
3. **Validación de filas** — verifica que cada fila tenga `producto_id`, `fecha`, `cantidad` y `precio_total`.
4. **Mapeo de campos** — agrega `organizacion_id`, `usuario_id` y fija `origen = 'csv'`.
5. **Insertar en PostgreSQL** — ejecuta `INSERT` masivo en la tabla `ventas`.
6. **Respuesta / Notificación** — devuelve el número de filas insertadas y, opcionalmente, dispara un evento de auditoría.

### Respuesta esperada

```json
{
  "insertadas": 150,
  "errores": 0,
  "origen": "csv"
}
```

---

## Workflow 2: Alerta de cumplimiento y revocación

**Propósito:** Detectar cuando un titular revoca su consentimiento y ejecutar el flujo de anonimización correspondiente.

### Disparador

- **Tipo:** Webhook `POST /revocacion-consentimiento`
- **Origen:** Backend tras registrar una revocación en la tabla `consentimientos`.
- **Payload:** `organizacion_id`, `usuario_id`, `finalidad`.

### Pasos

1. **Webhook** — recibe la notificación de revocación.
2. **Actualizar consentimiento** — marca `otorgado = false`, `fecha_revocacion = now()` y `anonimizado = true`.
3. **Anonimizar usuario** — actualiza `email` y `password_hash` del usuario afectado.
4. **Registrar auditoría** — inserta un evento `DELETE/ANONIMIZAR` en la tabla `auditoria`.
5. **Notificación** — envía confirmación al administrador del tenant y al titular si aplica.

### Respuesta esperada

```json
{
  "mensaje": "Consentimiento revocado y datos personales anonimizados.",
  "usuario_id": "user-uuid-001"
}
```

---

## Workflow 3: Generación y envío de reportes periódicos

**Propósito:** Generar reportes operativos automáticamente y enviarlos por correo a los administradores del tenant.

### Disparador

- **Tipo:** Trigger por cron (ej. cada lunes a las 08:00 UTC) o webhook `POST /generar-reporte`.
- **Frecuencia recomendada:** Semanal.

### Pasos

1. **Trigger** — inicia el workflow según la programación o la llamada manual.
2. **Consultar ventas** — ejecuta una query SQL sobre la tabla `ventas` del último periodo.
3. **Calcular indicadores** — totales, comparativas y productos más vendidos.
4. **Generar documento** — construye un PDF/HTML con los resultados.
5. **Enviar correo** — adjunta el reporte y lo envía a los destinatarios configurados.
6. **Registrar auditoría** — guarda el evento de generación y entrega del reporte.

### Respuesta esperada

```json
{
  "reporte_id": "rep-uuid-001",
  "periodo": "2026-11-20 / 2026-11-27",
  "enviado_a": ["admin@empresa.com"],
  "estado": "enviado"
}
```

---

## Consideraciones de seguridad

- Todos los webhooks deben validar el `X-API-Key` cuando esté configurado.
- Las queries a PostgreSQL deben incluir siempre `organizacion_id` para respetar el aislamiento multi-tenant.
- Las ejecuciones quedan registradas en la tabla `auditoria` para fines de trazabilidad.
- Se recomienda versionar los archivos JSON de los workflows en el repositorio bajo `Backend/n8n/`.

