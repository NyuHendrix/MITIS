# Agentes backend de MITIS

Los agentes se implementan en `src/services/agentes/` y se exponen mediante
`POST /api/v1/agentes/ejecutar`. No seleccionan ni llaman a proveedores de IA:
Breidy usa reglas deterministas y los análisis leen PostgreSQL directamente.
La columna heredada `agentes.proveedor_ia` es metadato de compatibilidad; no
configura ni enruta llamadas.

## Agentes disponibles

| Agente | Rol permitido | Acción | Entrada principal / resultado |
|---|---|---|---|
| `breidy` | admin, analista, vendedor, auditor | `interpretar` | Pregunta y fechas opcionales; reconoce una intención y delega. |
| `analista_margenes` | admin | `analizar` | Periodo; margen bruto por producto usando costos guardados en cada venta. |
| `analista_reportes` | admin, vendedor | `resumen` | Periodo; totales y desglose de ventas por producto y canal. Respuesta JSON, no PDF. |
| `lector_facturas` | analista | `validar` | Factura ya estructurada; revisa consistencia aritmética. No extrae archivos ni la registra. |
| `chat_documentos` | admin, analista, vendedor, auditor | `consultar` | Pregunta; declara que no hay documentos indexados hasta integrar un repositorio RAG. |
| `generador_multimedia` | admin | `generar_resumen` | Periodo; devuelve indicadores y series para que el cliente construya una visualización. |
| `asistente_soporte` | vendedor | `responder` | Pregunta; responde temas frecuentes o recomienda escalar a una persona. |
| `cumplimiento` | auditor | `consultar_estado` | `usuario_id` o `finalidad`; consulta consentimientos del tenant autenticado, solo lectura. |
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
(CPA). En el esquema actual solo hay ventas y costos unitarios capturados en
ellas: puede sumar ingresos, costos directos conocidos, margen bruto conocido y
señalar costos faltantes. No puede afirmar utilidad neta ni preparar estados
financieros legales.

No se implementan libro diario/mayor, partida doble, compras y gastos,
inventarios, cuentas por cobrar/pagar, bancos, nómina, activos/depreciación,
impuestos por transacción, declaraciones ni presentación ante Hacienda.
Tampoco emite dictámenes, certificaciones, auditorías o firmas profesionales.
Estas tareas requieren datos contables que hoy no existen en la base y revisión
y aprobación de un CPA habilitado en la jurisdicción aplicable. Toda respuesta
de cierre marca `revision_profesional_requerida: true`.

## Integraciones aún no disponibles

- Facturas: falta carga de archivos, OCR/XML confiable y almacenamiento de
  compras; el agente valida únicamente el objeto estructurado recibido.
- Documentos: falta repositorio autorizado, extracción, indexación y citas de
  fragmentos internos.
- Reportes: falta generación y almacenamiento de PDF.
- Multimedia: se entrega JSON para representación; no se genera una imagen.
- Asistente contable: hacen falta libros contables, gastos, pagos, bancos,
  nómina, activos, inventarios y configuración fiscal para ampliar su alcance.

No se envían preguntas, datos personales ni ventas a APIs externas desde estos
agentes.
