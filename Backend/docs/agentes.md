# Agentes backend de MITIS

Los agentes se implementan en `src/services/agentes/` y se exponen mediante
`POST /api/v1/agentes/ejecutar`. Los análisis y validaciones conservan reglas
deterministas; Kimi redacta una explicación basada en un resumen controlado de
sus resultados, sin reemplazar los cálculos ni los avisos de seguridad. La
columna heredada `agentes.proveedor_ia` es metadato de compatibilidad; no
configura ni enruta llamadas.

Configura `KIMI_API_KEY` en `Backend/.env` para usar la API de Moonshot. Es
posible elegir el modelo con `KIMI_MODEL` (por defecto `kimi-k3.1-pro`). Si no
hay una clave configurada, las operaciones deterministas siguen disponibles y
la respuesta incluye `ia.estado: "no_configurada"`. Además, cada usuario debe
tener activo el consentimiento `ai_recommendations`; sin él se devuelve
`ia.estado: "consentimiento_requerido"` y no se llama a Kimi. Kimi solo recibe los
hechos mínimos necesarios para redactar; no recibe identificadores de usuario,
correos, datos de facturas ni fragmentos de documentos. Los errores del
proveedor se reportan y no se ocultan con una respuesta inventada.

## Agentes disponibles

| Agente | Rol permitido | Acción | Entrada principal / resultado |
|---|---|---|---|
| `breidy` | admin, analista, vendedor, auditor, collaborator, client | `interpretar` | Pregunta y fechas opcionales; reconoce una intención y delega. |
| `analista_margenes` | admin, vendedor, client | `analizar` | Periodo; margen bruto por producto usando costos guardados en cada venta. |
| `analista_reportes` | admin, vendedor, client | `resumen` | Periodo; totales y desglose de ventas por producto y canal. Respuesta JSON, no PDF. |
| `lector_facturas` | admin, analista, collaborator | `validar` | Factura ya estructurada; revisa consistencia aritmética. No extrae archivos ni la registra. |
| `chat_documentos` | admin, analista, vendedor, auditor, collaborator, client | `consultar` | Pregunta; declara que no hay documentos indexados hasta integrar un repositorio RAG. |
| `generador_multimedia` | admin | `generar_resumen` | Periodo; devuelve indicadores y series para que el cliente construya una visualización. |
| `asistente_soporte` | admin, analista, vendedor, auditor, collaborator, client | `responder` | Pregunta; responde temas frecuentes o recomienda escalar a una persona. |
| `cumplimiento` | admin, auditor | `consultar_estado` | `usuario_id` o `finalidad`; consulta consentimientos del tenant autenticado, solo lectura. |
| `asistente_contable` | admin | `cierre_preliminar`, `alcance` | Borrador basado en ventas/costos existentes o inventario de capacidades y faltantes. |

`vendedor` corresponde al rol de cliente mostrado en la matriz de agentes. La
organización y el usuario siempre se toman de la sesión verificada, no de los
parámetros enviados por el cliente.

## Ejemplo de llamada

```json
{
  "agente": "asistente_contable",
  "accion": "cierre_preliminar",
  "parametros": {
    "desde": "2026-01-01",
    "hasta": "2026-01-31"
  }
}
```

Consulta los agentes disponibles en `GET /api/v1/agentes`. Cada ejecución
válida, rechazada o fallida queda en `bitacora_agente`; la bitácora guarda el
código de agente y la acción, no el texto completo de la pregunta ni datos de
factura. Las operaciones de negocio son de solo lectura.

## Alcance del asistente contable

El asistente prepara un **borrador**, no ejerce como contador público autorizado
(CPA). Puede sumar ingresos, costos directos conocidos y margen bruto conocido
de ventas; además, lee el balance de comprobación de los asientos contabilizados
en el periodo y señala costos faltantes. Presenta ventas y asientos por
separado; no los suma ni concilia automáticamente. No puede afirmar utilidad
neta ni preparar estados financieros legales.

La migración `20261203200142_add_accounting_core_tables.sql` incorpora
configuración, periodos, plan de cuentas, terceros, impuestos, comprobantes,
asientos de partida doble, pagos, movimientos bancarios, activos,
depreciaciones, nómina y declaraciones. Todavía faltan endpoints y procesos
para alimentar/revisar todos esos registros; el esquema no calcula por sí solo
impuestos, planillas, depreciaciones ni saldos por cobrar/pagar.

El agente no presenta declaraciones, no firma estados financieros ni emite
dictámenes, certificaciones o auditorías. Esas tareas requieren datos completos
y revisión/aprobación de un CPA habilitado en la jurisdicción aplicable. Toda
respuesta de cierre marca `revision_profesional_requerida: true`.

## Integraciones aún no disponibles

- Facturas: falta carga de archivos, OCR/XML confiable y flujo de aprobacion;
  el agente valida únicamente el objeto estructurado recibido.
- Documentos: falta repositorio autorizado, extracción, indexación y citas de
  fragmentos internos.
- Reportes: falta generación y almacenamiento de PDF.
- Multimedia: se entrega JSON para representación; no se genera una imagen.
- Asistente contable: las tablas ya estan creadas, pero faltan flujos de captura,
  contabilizacion, conciliacion y calculo fiscal/nómina para usarlas de extremo
  a extremo.

Kimi no recibe la pregunta original, identificadores, correos, contenido de
facturas ni fragmentos de documentos. Para redactar resúmenes recibe agregados
de ventas limitados a 20 filas con producto/canal y montos; soporte recibe solo
la respuesta genérica de su guía. Evalúa este flujo según la política de datos
de tu organización antes de habilitar una clave de Kimi.
