# Informe de Auditoría y Adaptación — MITIS · Módulo Breidy

## 1. Lo que ya está y se reutiliza
- **Backend (`Backend/src/`):** CommonJS, Express 5, `pg` plano, Zod/Joi, Jest + Supertest, ESLint.
- **Seguridad y Middlewares (`Backend/src/middlewares/`):** `verifyJWT.js`, `rbac.js`, `validate.js`, `errorHandler.js`, `verifyTurnstile.js`.
- **Agentes (`Backend/src/services/agentes/`):** `breidy.js`, `registro.js`, `analistaMargenes.js`, `analistaReportes.js`, `asistenteContable.js`, `asistenteCumplimiento.js`, `chatDocumentos.js`, `generadorMultimedia.js`, `lectorFacturas.js`, `mapeoCsv.js`, `soporteCliente.js`, `compartido.js`.
- **Capa de IA (`Backend/src/services/ia/`):** `provider.js`, `clasificadorIntenciones.js`, `agentResponder.js`, `ragDocumentos.js`, `requestContext.js`, `entitlements.js`, `consentimiento.js`, `mapeoColumnas.js`, `modelosLocal/`.
- **Modo determinista:** `Backend/src/services/consultaDeterminista.service.js`.
- **Rutas y Frontend:** `Backend/src/routes/agentes.routes.js`, `Frontend/src/pages/` (BreidyPage, BreidyHistoryPage, AgentExecutionsPage, AgentsAdminPage, AgentsHubPage, etc.).
- **Integración DeepSeek y Agente de Correo:** `Backend/src/services/deepseekClient.js`, `Backend/src/agents/emailAgent.js`, `Backend/src/services/imapService.js`, `Backend/src/services/excelAnalyzer.js`.

## 2. Lo que existe pero difiere del documento maestro
- El registro de agentes se llama `registro.js` (no `index.js`).
- La base de datos usa `pg` plano con `db.query` / transacciones y RLS por organización.
- `deepseekClient.js` y `emailAgent.js` se integraron recientemente siguiendo la estructura real del repositorio.

## 3. Lo que falta por alinear en siguientes fases
1. Integrar `deepseekClient.js` dentro de la cadena de proveedores en `Backend/src/services/ia/provider.js` sin romper los proveedores existentes.
2. Verificar que los 8 agentes en `Backend/src/services/agentes/` cumplan uniformemente el contrato (`ctx.db`, `bitacora_agente`, modo determinista y tono MITIS).
3. Conectar `emailAgent.js` a un endpoint o job programado si se desea ejecución automática desde el backend.

## 4. Riesgos o conflictos detectados
- No duplicar `provider.js` ni crear un orquestador paralelo al ya existente en `agentes/breidy.js` y `agentes/registro.js`.
- Mantener todas las pruebas unitarias (`npm test`) y `npm run lint` en verde en CI.

## 5. Plan de implementación por fases
- **Fase 0 (Completada):** Auditoría del repositorio y creación de `docs/ADAPTACION.md`.
- **Fase 1:** Integrar `deepseekClient.js` en `services/ia/provider.js` como proveedor configurable.
- **Fase 2:** Auditar y completar el contrato común y trazabilidad en `bitacora_agente` para los 8 agentes.
- **Fase 3:** Pruebas de extremo a extremo (ruta → middleware → orquestador → agente → bitácora).
