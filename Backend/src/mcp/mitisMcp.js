const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const analistaMargenes = require('../services/agentes/analistaMargenes');
const analistaReportes = require('../services/agentes/analistaReportes');
const asistenteCumplimiento = require('../services/agentes/asistenteCumplimiento');
const { McpServer, createMcpHandler } = require('@modelcontextprotocol/server');
const { toNodeHandler } = require('@modelcontextprotocol/node');
const { z } = require('zod/v4');

const periodSchema = z.object({
  desde: z.string().date(),
  hasta: z.string().date(),
});

function responderJson(data) {
  const text = JSON.stringify(data);
  return {
    content: [{ type: 'text', text }],
    structuredContent: data,
  };
}

function usuarioDesdeContexto(ctx) {
  const usuario = ctx?.http?.authInfo?.extra?.usuario;
  if (!usuario?.id || !usuario?.organizacion_id || !usuario?.rol) {
    throw new Error('La identidad MCP no está disponible.');
  }
  return usuario;
}

function exigirRol(usuario, rolesPermitidos) {
  if (!rolesPermitidos.includes(usuario.rol)) {
    throw new Error('Su rol no tiene permiso para ejecutar esta herramienta.');
  }
}

async function registrarHerramienta({ usuario, agenteCodigo, accion, resultado, duracionMs }) {
  const inicio = Date.now();
  const { rows } = await db.query(
    'SELECT id_agente FROM agentes WHERE codigo = $1 AND activo = true',
    [agenteCodigo]
  );
  if (!rows[0]) return;

  await db.query(
    `INSERT INTO bitacora_agente (
       organizacion_id, id_agente, usuario_id, entrada_resumen,
       salida_resumen, resultado, duracion_ms
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      usuario.organizacion_id,
      rows[0].id_agente,
      usuario.id,
      `mcp:${accion}`,
      resultado === 'correcto' ? 'Herramienta MCP completada.' : 'Herramienta MCP rechazada.',
      resultado,
      Math.min(duracionMs ?? Date.now() - inicio, 2147483647),
    ]
  );
}

function createMitisMcpServer() {
  const server = new McpServer({
    name: 'mitis',
    version: '1.0.0',
  });

  server.registerTool(
    'get_sales_summary',
    {
      title: 'Resumen de ventas',
      description: 'Obtiene un resumen verificable de ventas por producto y canal para el período indicado.',
      inputSchema: periodSchema,
      annotations: { readOnlyHint: true, destructiveHint: false },
    },
    async ({ desde, hasta }, toolCtx) => {
      const inicio = Date.now();
      const usuario = usuarioDesdeContexto(toolCtx);
      exigirRol(usuario, ['admin', 'analista', 'vendedor']);
      try {
        const resultado = await analistaReportes.ejecutar({
          organizacionId: usuario.organizacion_id,
          accion: 'resumen',
          parametros: { desde, hasta },
        });
        await registrarHerramienta({
          usuario,
          agenteCodigo: 'analista_reportes',
          accion: 'get_sales_summary',
          resultado: 'correcto',
          duracionMs: Date.now() - inicio,
        });
        return responderJson({
          fuente: 'PostgreSQL',
          herramienta: 'get_sales_summary',
          ...resultado,
        });
      } catch (error) {
        await registrarHerramienta({
          usuario,
          agenteCodigo: 'analista_reportes',
          accion: 'get_sales_summary',
          resultado: 'rechazado',
          duracionMs: Date.now() - inicio,
        }).catch(() => {});
        throw error;
      }
    }
  );

  server.registerTool(
    'get_profit_margins',
    {
      title: 'Márgenes de utilidad',
      description: 'Calcula el margen bruto por producto desde ventas y costos registrados.',
      inputSchema: periodSchema,
      annotations: { readOnlyHint: true, destructiveHint: false },
    },
    async ({ desde, hasta }, toolCtx) => {
      const inicio = Date.now();
      const usuario = usuarioDesdeContexto(toolCtx);
      exigirRol(usuario, ['admin', 'analista']);
      try {
        const resultado = await analistaMargenes.ejecutar({
          organizacionId: usuario.organizacion_id,
          accion: 'analizar',
          parametros: { desde, hasta },
        });
        await registrarHerramienta({
          usuario,
          agenteCodigo: 'analista_margenes',
          accion: 'get_profit_margins',
          resultado: 'correcto',
          duracionMs: Date.now() - inicio,
        });
        return responderJson({
          fuente: 'PostgreSQL',
          herramienta: 'get_profit_margins',
          ...resultado,
        });
      } catch (error) {
        await registrarHerramienta({
          usuario,
          agenteCodigo: 'analista_margenes',
          accion: 'get_profit_margins',
          resultado: 'rechazado',
          duracionMs: Date.now() - inicio,
        }).catch(() => {});
        throw error;
      }
    }
  );

  server.registerTool(
    'get_compliance_status',
    {
      title: 'Estado de cumplimiento',
      description: 'Consulta consentimientos registrados en la organización del usuario autenticado.',
      inputSchema: z.object({
        usuario_id: z.string().uuid().optional(),
        finalidad: z.string().trim().min(1).max(500).optional(),
        limite: z.number().int().min(1).max(100).default(50),
      }).refine((value) => value.usuario_id || value.finalidad, {
        message: 'Debe indicar usuario_id o finalidad.',
      }),
      annotations: { readOnlyHint: true, destructiveHint: false },
    },
    async ({ usuario_id, finalidad, limite }, toolCtx) => {
      const inicio = Date.now();
      const usuario = usuarioDesdeContexto(toolCtx);
      exigirRol(usuario, ['auditor', 'admin']);
      try {
        const resultado = await asistenteCumplimiento.ejecutar({
          organizacionId: usuario.organizacion_id,
          accion: 'consultar_estado',
          parametros: { usuario_id, finalidad, limite },
        });
        await registrarHerramienta({
          usuario,
          agenteCodigo: 'cumplimiento',
          accion: 'get_compliance_status',
          resultado: 'correcto',
          duracionMs: Date.now() - inicio,
        });
        return responderJson({
          fuente: 'PostgreSQL',
          herramienta: 'get_compliance_status',
          ...resultado,
        });
      } catch (error) {
        await registrarHerramienta({
          usuario,
          agenteCodigo: 'cumplimiento',
          accion: 'get_compliance_status',
          resultado: 'rechazado',
          duracionMs: Date.now() - inicio,
        }).catch(() => {});
        throw error;
      }
    }
  );

  return server;
}

const mcpHandler = createMcpHandler(createMitisMcpServer, {
  legacy: 'stateless',
  responseMode: 'json',
  maxRequestBodySize: 1024 * 1024,
});
const nodeHandler = toNodeHandler(mcpHandler);

async function attachMcpAuth(req, res, next) {
  const usuario = req.usuario;
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice('Bearer '.length)
    : req.cookies?.['__Host-mitis-session'] || '';

  req.auth = {
    token: bearer,
    clientId: usuario.id,
    scopes: [usuario.rol],
    extra: { usuario },
  };
  next();
}

function handleMcpRequest(req, res) {
  return void nodeHandler(req, res, req.body);
}

module.exports = {
  verifyJWT,
  attachMcpAuth,
  handleMcpRequest,
  createMitisMcpServer,
};
