# Red de Agentes MITIS

MITIS opera una red de agentes especializados coordinados por **Breidy**. Cada agente resuelve un dominio específico del negocio y se alimenta exclusivamente de los datos disponibles en el tenant; ningún agente genera información fuera de la base de datos, los documentos cargados o el contexto operativo autorizado.

---

## 1. Breidy — Orquestador de consultas

**Rol:** Intermediario entre el lenguaje natural del usuario y las consultas deterministas del sistema. Breidy no responde de memoria ni inventa cifras; solo interpreta la intención, extrae parámetros y delega la ejecución al motor de datos.

**Intenciones que enruta:**

| Intención | Descripción |
|-----------|-------------|
| `ventas_por_periodo` | Total y cantidad de ventas agrupadas por día en un rango de fechas. |
| `productos_mas_vendidos` | Ranking de productos por unidades vendidas e ingreso total. |
| `margen_por_producto` | Margen unitario y porcentual por producto. |
| `ventas_por_vendedor` | Desempeño de vendedores en un periodo. |
| `tendencia_mensual` | Evolución mensual de ventas para un año dado. |

**Política de "no inventar datos":**

- Siempre devuelve una estructura JSON con `intencion` y `parametros`.
- Si no puede interpretar la consulta, cae a modo determinista y pide reformular.
- La respuesta final incluye `evidence_json` con la fuente real de los datos (tablas de PostgreSQL).
- Nunca genera totales, promedios o proyecciones que no provengan de una consulta ejecutada contra la base de datos.

---

## 2. Lector de facturas

**Rol:** Extrae información estructurada de archivos de facturas o comprobantes para enriquecer el registro de compras/ventas.

**Consultas/tareas:**

- Identificar emisor, receptor, número de factura, fecha y monto total.
- Detectar líneas de producto/servicio y sus montos.
- Validar consistencia con el catálogo de productos registrado.
- Reportar discrepancias entre el documento y las ventas cargadas.

---

## 3. Analista de margen

**Rol:** Evalúa la rentabilidad de los productos comparando precio de venta contra costo unitario.

**Consultas/tareas:**

- Calcular margen unitario y porcentual por producto.
- Listar productos con margen negativo o bajo.
- Comparar márgenes entre categorías o periodos.
- Generar alertas cuando un producto cae por debajo del umbral de rentabilidad definido.

---

## 4. Narrador de reportes

**Rol:** Transforma tablas e indicadores en narrativa clara para que el usuario comprenda el estado del negocio sin analizar hojas de datos.

**Consultas/tareas:**

- Resumir resultados de ventas del mes o trimestre.
- Describir tendencias, picos y caídas en lenguaje natural.
- Explicar el desempeño por vendedor o producto.
- Generar borradores de informes ejecutivos con base en datos verificados.

---

## 5. Chat con documentos

**Rol:** Permite hacer preguntas sobre documentos cargados en el sistema (contratos, políticas, facturas, manuales) y obtiene respuestas basadas únicamente en su contenido.

**Consultas/tareas:**

- Responder preguntas puntuales citando el fragmento fuente.
- Resumir secciones específicas de un documento.
- Comparar cláusulas o términos entre archivos.
- Indicar cuando una pregunta no puede responderse con el documento proporcionado.

---

## 6. Asistente de soporte

**Rol:** Guía al usuario en el uso de la plataforma, resuelve dudas operativas y orienta sobre flujos comunes.

**Consultas/tareas:**

- Explicar cómo cargar un CSV, crear un producto o invitar usuarios.
- Indicar los pasos para revocar consentimiento o solicitar una exportación.
- Resolver dudas sobre roles y permisos.
- Escalar a soporte humano cuando la consulta excede su alcance.

---

## 7. Cumplimiento

**Rol:** Asistente de gobernanza de datos personales bajo la Ley N.º 8968 de Costa Rica.

**Consultas/tareas:**

- Verificar si un usuario tiene consentimiento vigente para una finalidad.
- Registrar otorgamiento o revocación de consentimientos.
- Ejecutar el flujo de baja con anonimización de datos personales.
- Informar al usuario sobre sus derechos ARCO y el estado de sus solicitudes.

---

## 8. Mapeo de CSV

**Rol:** Facilita la carga masiva de ventas sugiriendo la correspondencia entre columnas del archivo CSV y los campos del sistema.

**Consultas/tareas:**

- Leer encabezados del archivo CSV subido.
- Sugerir mapeo de columnas (fecha, producto, cantidad, total, vendedor).
- Detectar formatos de fecha o separadores inconsistentes.
- Previsualizar filas antes de la importación definitiva.

---

## 9. Pulso sereno

**Rol:** Agente de monitoreo operativo que presenta un resumen sereno del estado actual del negocio.

**Consultas/tareas:**

- Mostrar indicadores clave del día, semana o mes.
- Alertar sobre anomalías suaves (caídas de ventas, productos sin movimiento).
- Resumir la actividad reciente de importaciones, consultas y auditoría.
- Ofrecer recomendaciones de próximos pasos basadas en datos reales.

---

## Principios generales de la red

- **Determinismo primero:** toda cifra mostrada proviene de una consulta ejecutada sobre PostgreSQL.
- **Aislamiento por tenant:** cada agente filtra por `organizacion_id` del JWT.
- **Trazabilidad:** las ejecuciones de agentes quedan registradas en auditoría.
- **Límites éticos:** un agente indica claramente cuando no cuenta con datos suficientes o cuando una acción requiere consentimiento del titular.

