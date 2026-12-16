# MITIS · Documento de gobernanza

Versión 1.0 · 15 de diciembre de 2026 · Responsable del documento: Moisés U. Gaitán · Proyecto Final Full Stack, Forward CR

*Claridad sostenida: sereno en apariencia, gobernado por dentro.*

## 1. Propósito y alcance

Este documento define cómo se gobiernan los datos, la inteligencia artificial, la seguridad y los cambios en MITIS. Responde a tres preguntas que el anteproyecto plantea como el problema central: **quién puede ver, procesar o eliminar la información, con qué autorización, y cómo se demuestra**.

Cubre:

- La plataforma MITIS (frontend React + Vite, backend Node.js + Express, PostgreSQL en Supabase con RLS, workflows de n8n).
- Los 8 agentes de IA y el orquestador Breidy.
- Los datos de las PYMES clientes (ventas, productos, facturas, documentos) y los datos personales de sus usuarios.
- Las integraciones externas (BCCR, Hacienda, proveedor de IA, servicios de Google que se decidan activar).

No cubre: asesoría contable o legal para las PYMES, emisión de facturas electrónicas ni cálculo de impuestos (fuera de alcance según el anteproyecto, sección 6).

> Este documento es una guía técnica y organizativa. No es asesoría legal. La interpretación de la Ley N.° 8968 y de su reglamento conviene validarla con un profesional del derecho antes de producción.

## 2. Principios de gobernanza

1. **Los datos tienen dueño.** Cada dato pertenece a una organización (tenant) y nunca se mezcla con el de otra.
2. **Mínimo privilegio.** Cada rol y cada agente accede solo a lo que necesita.
3. **Determinismo sobre creatividad.** La IA interpreta la intención; la respuesta se construye siempre con datos de PostgreSQL, nunca con texto libre del modelo.
4. **Evidencia por defecto.** Toda acción relevante deja una bitácora que no se puede editar.
5. **Transparencia con el titular.** La persona sabe qué se captura, para qué, quién lo procesa y por cuánto tiempo.
6. **Revisión humana.** Ninguna respuesta de un agente sustituye al criterio del dueño del negocio ni del contador.
7. **Tono sereno.** Incluso en seguridad, errores o eliminación de datos: sin alarmismo, sin rojo de alerta, con información clara.
8. **Falla cerrada.** Si un control no puede verificarse, se deniega y se avisa con calma.

## 3. Roles y responsabilidades

### 3.1 Quién es responsable de qué datos

En MITIS conviven dos relaciones distintas con los datos. Conviene dejarlas claras desde el inicio, porque la Ley N.° 8968 distingue entre quien decide sobre la base de datos y quien la trata por encargo.

| Datos | Quién decide su finalidad | Papel de MITIS |
| --- | --- | --- |
| Datos de cuenta de los usuarios de MITIS (nombre, correo, rol, consentimientos) | MITIS | Responsable de la base de datos |
| Datos de negocio de cada PYME (ventas, productos, facturas, documentos) | La PYME | Proveedor que los trata por encargo de la PYME |
| Datos personales de clientes finales o proveedores de la PYME que aparezcan en facturas o documentos | La PYME | Proveedor que los trata por encargo de la PYME |

Consecuencia práctica: los Términos y Condiciones y la Política de Privacidad deben decir esto expresamente, y la PYME debe saber que es responsable de contar con base legítima para subir datos de terceros.

### 3.2 Roles internos del proyecto

| Rol | Responsabilidad | Persona |
| --- | --- | --- |
| Responsable de gobernanza | Aprobar este documento, decidir excepciones, revisar en cada hito | Moisés U. Gaitán |
| Responsable de protección de datos | Atender solicitudes de titulares, mantener el registro de tratamiento y los consentimientos | Moisés U. Gaitán (rol único en el MVP; separar si el equipo crece) |
| Responsable de seguridad | Gestionar riesgos, secretos, vulnerabilidades e incidentes | Moisés U. Gaitán |
| Responsable de IA | Aprobar agentes, proveedores y cambios de modelo; medir la calidad | Moisés U. Gaitán |

En un proyecto individual los cuatro roles recaen en una persona. Por eso la separación se logra con **procesos y evidencia** (PR con revisión de checklist, bitácoras, calendario de revisión) y no con distintas personas. Si se suman colaboradores, el primer rol que debe separarse es el de seguridad.

### 3.3 Roles de los usuarios de la plataforma (RBAC)

| Rol | Qué puede hacer | Qué nunca puede hacer |
| --- | --- | --- |
| Administrador | Configurar la organización, invitar usuarios, cargar datos, consultar todo dentro de su organización, generar y compartir reportes, solicitar la baja | Ver datos de otra organización |
| Colaborador | Cargar CSV, consultar métricas de su área, usar agentes operativos | Configurar la organización, invitar usuarios, ver bitácoras completas |
| Cliente (contador o invitado) | Ver y descargar reportes compartidos con él | Ver ventas, cargar datos o invocar agentes de análisis |
| Auditor | Leer bitácoras de agentes e integraciones, filtrar por agente, fecha y organización | Escribir, editar o borrar cualquier dato |

Nota de consistencia: el código actual usa los roles `admin`, `analista` y `vendedor`. Deben unificarse con estos cuatro antes de la entrega final, porque HU-06 exige el rol Auditor.

## 4. Inventario y clasificación de datos

### 4.1 Niveles de clasificación

| Nivel | Descripción | Ejemplos | Tratamiento |
| --- | --- | --- | --- |
| Público | Puede verse sin autenticación | Política de privacidad, términos, landing | Sin restricción |
| Interno | Operación del sistema sin datos personales | Catálogo de agentes, tipo de cambio, configuración | Autenticado |
| Confidencial | Datos de negocio de una organización | Ventas, costos, márgenes, productos, reportes | RLS por organización, cifrado en tránsito y en reposo |
| Personal | Datos que identifican a una persona | Nombre, correo, consentimientos, bitácoras con usuario | RLS, minimización, retención definida, acceso por rol |
| Restringido | Su exposición causa daño grave | Contraseñas (hash), tokens, claves de API, documentos contractuales | Nunca en logs, secretos fuera del repositorio, acceso mínimo |

### 4.2 Inventario de datos (resumen)

| Dato | Tabla o lugar | Clasificación | Finalidad | Quién accede |
| --- | --- | --- | --- | --- |
| Identidad del usuario | `usuario` / proveedor de identidad | Personal | Autenticar y autorizar | Sistema; Administrador de su organización |
| Rol | `rol`, `usuario.id_rol` | Interno | RBAC | Sistema |
| Consentimientos y versión de términos | `consentimiento` | Personal | Evidencia legal | Titular; Auditor; Responsable de protección de datos |
| Ventas, productos, canales | `venta`, `producto`, `canal` | Confidencial | Análisis de negocio | Administrador, Colaborador |
| Cargas de CSV | `carga_csv` | Confidencial | Trazabilidad de ingesta | Administrador, Colaborador |
| Facturas XML/PDF | Almacenamiento + `venta` | Confidencial / Personal | Registro de compras y ventas | Administrador, Colaborador |
| Documentos internos (RAG) | Almacén de documentos y vectores | Restringido | Consultas con cita de fuente | Administrador, Colaborador |
| Ejecuciones de agentes | `bitacora_agente` | Personal | Auditoría | Auditor; Administrador (propias) |
| Integraciones y workflows | `bitacora_integracion` | Interno | Auditoría | Auditor |
| Solicitudes de baja | `solicitud_eliminacion` | Personal | Ejercicio de derechos | Titular; Responsable de protección de datos |
| Reportes generados | `reporte_generado` + almacenamiento privado | Confidencial | Entrega al contador | Administrador; Cliente destinatario |
| Tipo de cambio | `tipo_cambio_referencia` | Interno | Reportes | Todos |
| Voz (si se activa el asistente por voz) | Audio transitorio | Personal | Interacción por voz | Solo durante la sesión |

El inventario se revisa en cada hito y siempre que se agregue una tabla, un agente o una integración.

## 5. Ciclo de vida del dato

| Fase | Regla |
| --- | --- |
| Recolección | Solo lo necesario para la finalidad declarada. Campos opcionales marcados como tales (por ejemplo `costo_unitario`: si falta, el agente lo dice y no lo inventa). |
| Validación | Esquemas Joi en el backend, límites de tamaño y de filas, neutralización de fórmulas en CSV. Las filas inválidas se separan y se informan, no se descartan en silencio. |
| Uso | Solo para la finalidad consentida. Los agentes reciben la pregunta y, si aplica, identificadores anonimizados, nunca datos crudos de ventas. |
| Almacenamiento | PostgreSQL con RLS por organización; almacenamiento de archivos privado; cifrado en reposo del proveedor. |
| Compartición | Solo con roles autorizados y con enlaces firmados y temporales (por ejemplo, reportes para el contador). |
| Retención | Según la sección 8. |
| Eliminación | Anonimización o borrado con registro inmutable de que se ejecutó (sin conservar el dato personal). |

## 6. Consentimiento y transparencia

### 6.1 Qué se consiente y cuándo

| Consentimiento | Momento | ¿Obligatorio? | Registro |
| --- | --- | --- | --- |
| Términos y Condiciones | Registro | Sí | `consentimiento` con `version_terminos` y fecha |
| Política de Privacidad | Registro | Sí | Igual |
| Análisis con agentes de IA (envío de la pregunta a un proveedor externo) | Registro o primer uso de Breidy | Sí para usar IA; sin él rige el modo determinista | Igual, tipo `ia` |
| Informe mensual por correo | Opcional en registro | No | Igual, tipo `informe` |
| Asistente por voz (si se implementa) | Primer uso | No | Igual, tipo `voz` |

### 6.2 Reglas

- El consentimiento es **informado, específico y revocable**, y cada tipo se pide por separado (no se agrupan en una sola casilla).
- Cuando cambian los términos se publica una versión nueva y se solicita aceptación de nuevo; la versión anterior se conserva como evidencia.
- Revocar el consentimiento de IA no bloquea la plataforma: se activa el modo determinista con un aviso sereno.
- Los textos públicos (Política de Privacidad y Términos y Condiciones) deben explicar qué datos se capturan, para qué, qué terceros e IA intervienen, cómo se protegen, cuánto tiempo se conservan y cómo ejercer derechos.

## 7. Derechos de los titulares

Los titulares pueden pedir **acceso, rectificación, supresión** de sus datos y **revocar su consentimiento**. Procedimiento propuesto:

| Paso | Acción | Responsable | Plazo interno propuesto |
| --- | --- | --- | --- |
| 1 | Solicitud desde el perfil (o por correo de contacto) | Titular | — |
| 2 | Verificación de identidad (reautenticación + código de un solo uso) | Sistema | Inmediato |
| 3 | Registro en `solicitud_eliminacion` o en el registro de solicitudes (estado: pendiente) | Sistema | Inmediato |
| 4 | Evaluación: qué se puede suprimir y qué debe conservarse por mandato legal | Responsable de protección de datos | 5 días hábiles |
| 5 | Ejecución (workflow n8n #3 para bajas; exportación o corrección para acceso y rectificación) | Sistema / Responsable | Según la solicitud |
| 6 | Plazo de gracia para la baja (propuesta: 30 días, recuperable) | Sistema | 30 días |
| 7 | Confirmación al titular y cierre en bitácora | Sistema | Al finalizar |

Los plazos son metas internas del MVP; deben contrastarse con lo que establezcan la ley y su reglamento. Cuando la solicitud la hace un Administrador sobre los datos de su organización, la baja afecta a toda la organización y exige confirmación reforzada.

## 8. Retención y eliminación

Propuesta inicial, a validar con el contador y con asesoría legal:

| Categoría | Retención propuesta | Al vencer |
| --- | --- | --- |
| Datos de cuenta | Mientras la cuenta esté activa | Anonimizar tras la baja |
| Ventas, facturas y reportes | Mientras la cuenta esté activa y el tiempo que exija la normativa comercial y tributaria aplicable | Eliminar o anonimizar |
| Documentos RAG | Hasta que el usuario los elimine o se dé de baja | Eliminar archivo y vectores |
| Bitácoras de agentes e integraciones | Plazo definido en la política de auditoría (propuesta: 12 meses en línea, luego archivo) | Archivar o anonimizar el identificador de usuario |
| Consentimientos | Todo el tiempo necesario para probar el cumplimiento | Conservar como evidencia mínima |
| Enlaces de reportes | 15 minutos de vigencia; el archivo se mantiene según el reporte | Regenerar enlace |
| Audio de voz | Solo durante la sesión; no se almacena | Descartar |

La anonimización conserva únicamente lo exigido por ley, rompe el vínculo con la persona y deja un registro inmutable del hecho. Un trabajo programado aplica estas reglas y registra su ejecución.

## 9. Gobernanza de la inteligencia artificial

### 9.1 Reglas de oro

1. **El modelo clasifica, el backend responde.** El LLM elige entre intenciones de una lista cerrada y extrae parámetros; la consulta es parametrizada y la respuesta se arma con datos de PostgreSQL.
2. **Sin SQL libre desde el modelo.** Nunca se ejecuta texto generado por un LLM contra la base de datos.
3. **Sin datos crudos en el prompt.** Solo la pregunta y, cuando aplica, identificadores anonimizados.
4. **Salida validada.** La respuesta del modelo debe cumplir un esquema estricto; si no, se descarta y se usa el modo determinista.
5. **Tratar los documentos como datos, no como instrucciones** (defensa ante inyección indirecta de prompts en el chat con documentos).
6. **Revisión humana obligatoria** antes de tomar decisiones relevantes; esto se indica en la interfaz.
7. **Todo queda en bitácora**: agente, rol, organización, entrada resumida, resultado y duración.

### 9.2 Registro de agentes

| # | Agente | Datos que toca | Proveedor | Rol que lo usa | Nivel de riesgo |
| --- | --- | --- | --- | --- | --- |
| 1 | Breidy (orquestador) | Pregunta del usuario | Proveedor de IA | Todos | Medio |
| 2 | Analista de márgenes | Ventas, costos | Determinista | Administrador | Bajo |
| 3 | Analista de reportes | Ventas, tipo de cambio | Determinista | Administrador, Cliente | Bajo |
| 4 | Lector de facturas | XML/PDF (puede incluir datos personales) | OCR + LLM | Colaborador | Alto |
| 5 | Chat RAG de documentos | Documentos internos | Proveedor de IA | Todos | Alto |
| 6 | Generador multimedia | Datos agregados del panel | Proveedor de IA | Administrador | Medio |
| 7 | Soporte al cliente | Consulta de un cliente final | Proveedor de IA | Cliente | Medio |
| 8 | Asistente de cumplimiento | Tablas de gobernanza | Determinista | Auditor | Bajo |

Los proveedores del anteproyecto (Groq, OpenRouter, Gemini Flash) son intercambiables detrás de `services/ia/provider.js`. Si se decide usar un único proveedor, esta tabla y la Política de Privacidad deben actualizarse el mismo día.

### 9.3 Gestión de proveedores y modelos de IA

- Antes de activar un proveedor: revisar sus condiciones sobre uso de datos (que no se usen para entrenar), ubicación del procesamiento y retención, y registrar la decisión en la sección 11.
- Un cambio de proveedor o de modelo requiere un PR con: motivo, resultado de las pruebas de calidad y actualización del registro de terceros.
- Las claves de API viven en variables de entorno y GitHub Secrets, nunca en el repositorio ni en el frontend.
- Cuota y costo: límites por organización y por usuario para que una cuenta no agote la cuota gratuita de todas (restricción de diseño: presupuesto de IA cero).

### 9.4 Calidad y supervisión

| Métrica | Meta | Cómo se mide |
| --- | --- | --- |
| Preguntas correctas en los agentes definidos | ≥ 90 % | Conjunto fijo de preguntas de prueba con respuesta esperada |
| Tiempo de respuesta de Breidy | ≤ 5 s en el 90 % de los casos | Métricas de latencia |
| Operación sin IA | 100 % de las 5 consultas base | Prueba automatizada con el proveedor apagado |
| Agentes con bitácora y rol asignado | 8/8 | Revisión por hito |

### 9.5 Asistente por voz (si se implementa)

La voz puede contener datos personales y es una nueva superficie de ataque. Reglas: consentimiento propio y opcional, indicador visible de que el micrófono está activo, el audio no se almacena, la transcripción pasa por las mismas reglas que cualquier otra pregunta a Breidy (lista cerrada de intenciones, mismo RBAC, misma bitácora) y toda acción con efecto (cargar, compartir, eliminar) exige confirmación explícita en pantalla.

## 10. Gobernanza de seguridad (NIST CSF 2.0)

| Función | Qué se hace en MITIS | Evidencia |
| --- | --- | --- |
| Gobernar | Este documento, un responsable único, nivel de riesgo aceptable, revisión en cada hito | Versión del documento y acta de revisión |
| Identificar | Inventario de datos, activos, secretos, integraciones y agentes | Secciones 4, 9.2 y 11 |
| Proteger | JWT de vida corta validado por `iss`, `aud` y algoritmo fijo; RBAC en middleware + RLS en PostgreSQL; Joi; Helmet; CORS con lista; rate limiting; TLS 1.2+ con HSTS; secretos fuera del repositorio; MFA para Administrador y Auditor | Pruebas automatizadas, escaneo de cabeceras |
| Detectar | Logs sin datos sensibles, alertas por ráfagas de 401/403, Dependabot, secret scanning, revisión de inicios de sesión inusuales | Alertas y bitácoras |
| Responder | Plan de incidentes de la sección 12 | Registro de incidentes |
| Recuperar | Respaldos de Supabase, redespliegue desde GitHub, prueba de restauración | Informe de prueba de restauración |

**Aislamiento entre organizaciones.** El backend toma la organización del token (nunca de la URL ni del cuerpo), la fija con `set_config` dentro de una transacción y PostgreSQL aplica RLS con `FORCE ROW LEVEL SECURITY` y un rol de aplicación sin `BYPASSRLS`. Cada prueba de aislamiento se ejecuta con dos organizaciones en cada push.

**Gestión de secretos.** Rotación ante cualquier sospecha y como mínimo en cada hito; claves distintas por entorno; `.env.example` sin credenciales reales; la clave de servicio de Supabase jamás llega al navegador.

**Gestión de vulnerabilidades.** `npm audit` y Dependabot en CI; las críticas y altas bloquean el merge; acciones de GitHub fijadas por versión.

## 11. Terceros e integraciones

| Tercero | Para qué | Datos que recibe | Controles | Estado |
| --- | --- | --- | --- | --- |
| Supabase (PostgreSQL, almacenamiento) | Base de datos y archivos | Todos los datos de la plataforma | RLS, cifrado en reposo, respaldos, claves separadas | Activo |
| Netlify | Hosting del frontend | Tráfico web | HTTPS, cabeceras de seguridad | Activo |
| n8n | Automatización | Facturas, solicitudes de baja, tipo de cambio | Webhooks firmados, secretos por entorno | Activo |
| Proveedor(es) de IA | Interpretación de intención y respuestas auxiliares | Pregunta del usuario e identificadores anonimizados | Consentimiento de IA, sin datos crudos, límites de cuota | A confirmar proveedor |
| BCCR | Tipo de cambio | Ninguno personal | Timeout, reintento, valor en caché | Activo |
| Hacienda (consulta de contribuyentes) | Verificar cédula jurídica | Cédula del proveedor | Timeout de 5 s, marca "pendiente de verificar" | Opcional |
| Servicios de Google (Gmail, Drive, Sheets, Cloud Storage u otros) | Lectura de correos con facturas, almacenamiento u otros usos | Depende del servicio | Alcances mínimos (OAuth), cuenta de servicio dedicada, consentimiento explícito de la PYME | Planificado |

Reglas para cualquier tercero nuevo: justificar la necesidad, usar el alcance mínimo, registrarlo aquí, actualizar la Política de Privacidad y evaluar si implica transferir datos fuera del país, caso que requiere consentimiento y debe revisarse con asesoría legal.

## 12. Gestión de incidentes

| Severidad | Ejemplo | Primera respuesta | Notificación |
| --- | --- | --- | --- |
| Alta | Acceso entre organizaciones, secreto expuesto, fuga de datos | Contener de inmediato: revocar tokens y sesiones, rotar secretos, aislar el componente | Titulares y autoridades según lo que exija la normativa vigente (validar plazos con asesoría legal) |
| Media | Cuenta comprometida, proveedor de IA con comportamiento anómalo | Bloquear la cuenta o activar el modo determinista | Administrador de la organización |
| Baja | Intento fallido repetido, error de validación masivo | Registrar y observar | Bitácora |

**Pasos:** detectar → contener → evaluar alcance (qué datos, qué organizaciones) → erradicar la causa → recuperar → notificar → documentar y aprender. Cada incidente genera un registro con fecha, alcance, causa, acciones y mejora. Los mensajes a los usuarios mantienen el tono sereno: dicen qué pasó, qué datos fueron o no afectados y qué se hizo.

## 13. Auditoría y bitácoras

- `bitacora_agente`: cada ejecución de agente (quién, qué agente, rol, organización, resultado, duración).
- `bitacora_integracion`: cada llamada a una API externa y cada ejecución de los 3 workflows de n8n.
- Bitácora de acceso a bitácoras: cuando el Auditor consulta, queda registrado.
- **Inmutabilidad:** triggers que impiden UPDATE y DELETE y encadenamiento de hashes (cada fila incluye el hash de la anterior) para poder demostrar que no hubo alteraciones.
- **Contenido:** sin contraseñas, tokens ni datos sensibles en crudo; enmascarar donde corresponda.
- **Revisión:** el Responsable de gobernanza revisa una muestra en cada hito; el Auditor tiene acceso de solo lectura continuo.

## 14. Gestión de cambios y calidad

| Elemento | Regla |
| --- | --- |
| Ramas | `main` (estable), `develop` (integración), `feature/...`, `fix/...` |
| Cambios | Siempre por Pull Request; ningún push directo a `main` |
| Checklist de PR | ¿Toca datos personales? ¿Agrega tabla o agente? ¿Cambia permisos? ¿Requiere actualizar este documento, la Política de Privacidad o el inventario? |
| CI (GitHub Actions) | ESLint, pruebas Jest/Vitest, `npm audit`, escaneo de secretos |
| Migraciones | Versionadas, reversibles y revisadas; las tablas nuevas incluyen RLS desde su creación |
| Entornos | Desarrollo, pruebas y producción separados, con datos sintéticos fuera de producción |
| Documentación | La carpeta `docs/` del backend (`api.md`, `security.md`, `agentes.md`, `n8n.md`, `database.md`, `governance-ley-8968.md`) se actualiza en el mismo PR que el cambio |

## 15. Riesgos de gobernanza

| Riesgo | Prob./Imp. | Tratamiento |
| --- | --- | --- |
| Roles del código distintos a los del anteproyecto | Alta/Media | Unificar los 4 roles y probar la matriz rol × endpoint |
| Política de Privacidad desalineada con el proveedor de IA real | Media/Alta | Actualizar ambos en el mismo cambio |
| Acceso entre organizaciones por RLS mal configurado | Media/Alta | `FORCE RLS`, rol sin `BYPASSRLS`, pruebas con dos organizaciones |
| Bitácora que nadie revisa | Media/Media | Alertas y revisión por hito |
| Retención sin aplicar | Media/Media | Trabajo programado con registro |
| Un único responsable para todos los roles | Alta/Media | Procesos y evidencia; separar el rol de seguridad si crece el equipo |
| Datos de terceros subidos sin base legítima por la PYME | Media/Media | Cláusula en los Términos y aviso en pantalla de carga |

## 16. Indicadores de gobernanza

| Indicador | Meta |
| --- | --- |
| Consentimientos registrados por usuario activo | 100 % |
| Solicitudes de titulares atendidas dentro del plazo interno | 100 % |
| Pruebas de aislamiento entre organizaciones en CI | Verdes en cada push |
| Agentes con bitácora, rol y registro en el inventario | 8/8 |
| Vulnerabilidades críticas o altas abiertas | 0 al cierre de cada hito |
| Prueba de restauración de respaldos | 1 por hito |
| Revisión de este documento | En cada hito y ante cambios de proveedor, agente o tabla |

## 17. Plan de implementación y checklist

**Antes de la entrega final**

- [ ] Unificar roles a Administrador, Colaborador, Cliente y Auditor.
- [ ] Añadir `id_org` a todas las tablas de negocio y a las bitácoras, con RLS y `FORCE`.
- [ ] Publicar Política de Privacidad y Términos y Condiciones con versión y fecha.
- [ ] Registrar consentimientos por tipo (términos, privacidad, IA, informe).
- [ ] Implementar la baja con reautenticación, plazo de gracia, workflow n8n #3 y confirmación.
- [ ] Añadir exportación de datos (acceso) y edición de perfil (rectificación).
- [ ] Bitácoras inmutables con trigger y hash encadenado.
- [ ] Registrar el proveedor de IA real en las secciones 9.2 y 11 y en la Política de Privacidad.
- [ ] Pruebas de seguridad: matriz rol × endpoint, aislamiento con dos organizaciones, webhooks sin firma, CSV malicioso.
- [ ] Dependabot, `npm audit` y escaneo de secretos activos en el repositorio.
- [ ] Documentar un plan de incidentes de una página y una prueba de restauración.
- [ ] Actualizar `docs/governance-ley-8968.md` para que coincida con este documento.

**Después del MVP**

- [ ] Separar el rol de seguridad del de gobernanza.
- [ ] Evaluar la inscripción de bases de datos ante la autoridad de protección de datos y el cumplimiento del reglamento (con asesoría legal).
- [ ] Política de retención automatizada y auditoría externa.
- [ ] Contrato de encargo de tratamiento tipo para las PYMES.

## Anexo A · Registro de actividades de tratamiento (plantilla)

| Campo | Ejemplo |
| --- | --- |
| Actividad | Análisis de márgenes por producto |
| Responsable | La PYME (MITIS como encargado) |
| Finalidad | Apoyar decisiones de venta |
| Categorías de datos | Ventas, productos, costos |
| Titulares | Clientes finales (agregado, sin identificar) |
| Base | Consentimiento / relación contractual con la PYME |
| Destinatarios | Administrador; contador (reporte) |
| Terceros e IA | Ninguno (agente determinista) |
| Retención | Según sección 8 |
| Medidas de seguridad | RLS, RBAC, TLS, bitácora |

## Anexo B · Glosario

- **RBAC:** control de acceso basado en roles.
- **RLS:** seguridad a nivel de fila en PostgreSQL.
- **Tenant:** organización cliente aislada de las demás.
- **Modo determinista:** ejecución de las consultas base sin IA.
- **RAG:** respuesta de la IA basada en documentos propios con cita de la fuente.
- **PRODHAB:** Agencia de Protección de Datos de los Habitantes de Costa Rica.

## Anexo C · Control de versiones del documento

| Versión | Fecha | Cambio | Autor |
| --- | --- | --- | --- |
| 1.0 | 15-12-2026 | Primera versión | Moisés U. Gaitán |
