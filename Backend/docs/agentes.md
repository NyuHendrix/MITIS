# Agentes backend de MITIS

Los agentes se implementan en `src/services/agentes/` y se exponen mediante
`POST /api/v1/agentes/ejecutar`. Los análisis y validaciones conservan reglas
deterministas; el proveedor externo redacta una explicación basada en un
resumen controlado de sus resultados, sin reemplazar los cálculos ni los avisos
de seguridad. La columna heredada `agentes.proveedor_ia` es metadato de
compatibilidad; no configura ni enruta llamadas.

## Proveedor externo de IA

Se usa un solo proveedor externo a la vez (`src/services/ia/provider.js`). La
selección se resuelve en `src/config/env.js` con este orden:
`KIMI_API_KEY` → `AI_PROVIDER` declarado → primera clave disponible
(`kimi`, `groq`, `openrouter`, `gemini`). Las claves por proveedor son
`KIMI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` y `GEMINI_API_KEY`; el
modelo de chat se define con `KIMI_MODEL` (Kimi, por defecto `kimi-k3.1-pro`) o
`AI_MODEL` para el resto. Las capacidades opcionales se habilitan con
`AI_VISION_MODEL` (lectura de facturas) y `AI_IMAGE_MODEL` (imagen del resumen
multimedia).

Si no hay una clave configurada, las operaciones deterministas siguen
disponibles y la respuesta incluye `ia.estado: "no_configurada"`. Además, cada
usuario debe tener activo el consentimiento `ai_recommendations`; sin él se
devuelve `ia.estado: "consentimiento_requerido"` y no se llama al proveedor
externo. El proveedor solo recibe los hechos mínimos necesarios para redactar;
no recibe identificadores de usuario, correos ni datos de facturas. Los errores
del proveedor se reportan y no se ocultan con una respuesta inventada.

## Capacidades y modelos locales

`GET /api/v1/agentes/modelos` (cualquier usuario autenticado) devuelve:

- `proveedor`: `proveedor`, `configurado`, `modeloChat`, `modeloVision`, `modeloImagen`.
- `capacidades`: booleanos `chat`, `vision`, `imagen`.
- `modelos_locales`: nombre y uso de los modelos que se ejecutan dentro del
  backend sin salir del servidor (`local:naive-bayes-intenciones-v1`,
  `local:embeddings-hashing-v1`, `local:embeddings-mapeo-columnas-v1`,
  `local:regresion-lineal-v1`, `local:rag-embeddings-v1`).
- `clasificador`: descripción del clasificador de intenciones y sus categorías
  de agente.

Estos modelos locales son la ruta de degradación: el clasificador de
intenciones, la búsqueda semántica de preguntas frecuentes, la recuperación de
fragmentos de documentos, la sugerencia de mapeo de CSV y el pronóstico lineal
de series no requieren proveedor externo ni consentimiento de IA.

## Agentes disponibles

| Agente | Rol permitido | Acción | Entrada principal / resultado |
|---|---|---|---|
| `breidy` | admin, analista, vendedor, auditor, collaborator, client | `interpretar` | Pregunta y fechas opcionales; reconoce una intención y delega. |
| `analista_margenes` | admin, vendedor, client | `analizar` | Periodo; margen bruto por producto usando costos guardados en cada venta. |
| `analista_reportes` | admin, vendedor, client | `resumen` | Periodo; totales y desglose de ventas por producto y canal. Respuesta JSON, no PDF. |
| `lector_facturas` | admin, analista, collaborator | `validar`, `extraer` | `validar` revisa una factura estructurada; `extraer` envía una imagen (`imagen_base64`, `tipo_imagen`, `contexto`) al modelo de visión y devuelve la factura con `persistida: false` y `requiere_revision_humana: true`. |
| `chat_documentos` | admin, analista, vendedor, auditor, collaborator, client | `consultar` | Pregunta; recupera fragmentos de los documentos internos activos y responde con citas. Sin documentos indexados devuelve `sin_documentos_indexados`. |
| `generador_multimedia` | admin | `generar_resumen` | Periodo; devuelve indicadores, series y pronóstico lineal con advertencias de confiabilidad. |
| `asistente_soporte` | admin, analista, vendedor, auditor, collaborator, client | `responder` | Pregunta; responde preguntas frecuentes con búsqueda semántica local o escala a una persona. |
| `cumplimiento` | admin, auditor | `consultar_estado` | `usuario_id` o `finalidad`; consulta consentimientos del tenant autenticado, solo lectura. |
| `asistente_contable` | admin | `cierre_preliminar`, `alcance` | Borrador basado en ventas/costos existentes o inventario de capacidades y faltantes. |
| `mapeo_csv` | admin, vendedor | `sugerir` | Encabezados de un CSV; sugiere la correspondencia con campos de ventas, marca `faltantes` y `sin_mapear`. Es una sugerencia local y no almacena el archivo. |

Breidy acepta además `parametros.modo` con los valores `analitico` (predeterminado),
`ejecutivo` o `explorar`. El modo solo cambia las instrucciones de presentación de
la respuesta: nunca amplía los datos disponibles ni permite omitir las validaciones.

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

## Historial de ejecuciones

| Método y ruta | Roles | Uso |
|---|---|---|
| `GET /api/v1/agentes/ejecuciones` | admin, analista, auditor | Lista las ejecuciones recientes de la organización. Acepta `agente`, `resultado` (`correcto`, `error`, `rechazado`) y `limit` (1–100, por defecto 25). Devuelve `id`, `agente`, `agente_nombre`, `entrada_resumen`, `salida_resumen`, `resultado`, `duracion_ms` y `fecha`. |
| `GET /api/v1/agentes/:codigo/ejecuciones` | roles del agente | Lista las ejecuciones de un agente por su código del registro (por ejemplo `breidy`). Valida que el rol de la sesión tenga acceso al agente y acepta `resultado` y `limit`. |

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

## Documentos de conocimiento

Los documentos internos que alimentan a `chat_documentos` se administran con
`/api/v1/documentos` (montado en `src/routes/index.js`, tabla
`documentos_conocimiento` creada por la migración
`20261214193000_add_documentos_conocimiento.sql`):

| Método y ruta | Rol | Descripción |
|---|---|---|
| `GET /api/v1/documentos` | admin, analista, auditor | Lista los documentos activos de la organización (título, fechas y número de caracteres). |
| `POST /api/v1/documentos` | admin | Crea un documento con `titulo` (1–200) y `contenido` (1–50000). |
| `POST /api/v1/documentos/:id/desactivar` | admin | Marca el documento como inactivo; deja de recuperarse en las consultas RAG. |

Los documentos se recuperan en caliente con el índice de embeddings local
(`ragDocumentos.consultar`), que limita la búsqueda a los documentos activos
del tenant y adjunta citas por fragmento. No se envían documentos completos a
ningún proveedor externo.

## Integraciones aún no disponibles

- Facturas: no hay flujo de aprobación ni registro en compras; el agente valida
  objetos estructurados o extrae datos de una imagen con visión, pero nunca
  persiste el resultado (`persistida: false`, `requiere_revision_humana: true`).
- Documentos: la carga es texto plano (sin PDF/OCR ni adjuntos); falta
  reindexación persistente y control de versiones.
- Reportes: falta generación y almacenamiento de PDF.
- Multimedia: el resumen se entrega como JSON con indicadores y pronóstico; la
  imagen solo se genera si `AI_IMAGE_MODEL` está configurado.
- Asistente contable: las tablas ya están creadas, pero faltan flujos de captura,
  contabilización, conciliación y cálculo fiscal/nómina para usarlas de extremo a
  extremo.

El proveedor externo no recibe la pregunta original de los documentos internos,
identificadores, correos, contenido de facturas ni fragmentos de documentos
completos. Para redactar resúmenes recibe agregados de ventas limitados a 20
filas con producto/canal y montos; soporte responde con su guía local. La única
excepción es `lector_facturas.extraer`, que envía la imagen al modelo de visión
solo con consentimiento activo y sin almacenarla. Evalúa este flujo según la
política de datos de tu organización antes de habilitar una clave de IA.
