const db = require('../config/db');
const agentes = require('../services/agentes/registro');
const agenteResponder = require('../services/ia/agentResponder');
const {
  estadoCapacidades,
  disponibleVision,
  disponibleImagen,
} = require('../services/ia/provider');
const clasificador = require('../services/ia/clasificadorIntenciones');
const embeddings = require('../services/ia/modelosLocal/embeddings');
const pronostico = require('../services/ia/modelosLocal/pronostico');
const mapeoColumnas = require('../services/ia/mapeoColumnas');
const ragDocumentos = require('../services/ia/ragDocumentos');
const { sugerirSiguientesPasos } = require('../services/agentes/compartido');

function crearError(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

const AGENT_ROLE_ALIASES = Object.freeze({
  admin_maestro: 'admin',
  pyme: 'vendedor',
  colaborador: 'analista',
});

function rolesPublicos(roles) {
  const aliases = { admin: 'admin_maestro', vendedor: 'pyme', analista: 'colaborador' };
  return [...new Set(roles.flatMap((role) => [role, aliases[role]].filter(Boolean)))];
}

async function registrarEjecucion({
  organizacionId,
  usuarioId,
  agenteId,
  agenteCodigo,
  accion,
  resultado,
  duracionMs,
}) {
  await db.query(
    `INSERT INTO bitacora_agente (
       organizacion_id, id_agente, usuario_id, entrada_resumen,
       salida_resumen, resultado, duracion_ms
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      organizacionId,
      agenteId,
      usuarioId,
      `${agenteCodigo}:${accion}`,
      resultado === 'correcto' ? 'Ejecución completada.' : 'Ejecución no completada.',
      resultado,
      Math.min(duracionMs, 2147483647),
    ]
  );
}

async function ejecutar({ codigo, accion, parametros, usuario, profundidad = 0, visitados = new Set() }) {
  if (profundidad > 3) {
    throw crearError('La delegación entre agentes excedió el límite permitido.', 400);
  }
  const claveVisita = `${codigo}:${accion}`;
  if (visitados.has(claveVisita)) {
    throw crearError('Se detectó un ciclo de delegación entre agentes.', 400);
  }
  const siguientesVisitados = new Set(visitados);
  siguientesVisitados.add(claveVisita);
  const definicion = agentes[codigo];
  if (!definicion) throw crearError('Agente no encontrado.', 404);
  const codigoDb = definicion.codigoDb || codigo;

  const { rows } = await db.query(
    'SELECT id_agente FROM agentes WHERE codigo = $1 AND activo = true',
    [codigoDb]
  );
  if (!rows[0]) throw crearError('Agente no disponible.', 404);

  const inicio = Date.now();
  const effectiveRole = AGENT_ROLE_ALIASES[usuario.rol] || usuario.rol;
  if (!definicion.roles.includes(effectiveRole)) {
    await registrarEjecucion({
      organizacionId: usuario.organizacion_id,
      usuarioId: usuario.id,
      agenteId: rows[0].id_agente,
      agenteCodigo: codigo,
      accion,
      resultado: 'rechazado',
      duracionMs: Date.now() - inicio,
    });
    throw crearError('Su rol no tiene permiso para ejecutar este agente.', 403);
  }

  let salida;
  try {
    salida = await definicion.servicio.ejecutar({
      organizacionId: usuario.organizacion_id,
      usuarioId: usuario.id,
      accion,
      parametros,
      colaborar: (destinoCodigo, destinoAccion, destinoParametros = {}) => ejecutar({
        codigo: destinoCodigo,
        accion: destinoAccion,
        parametros: destinoParametros,
        usuario,
        profundidad: profundidad + 1,
        visitados: siguientesVisitados,
      }),
    });
  } catch (error) {
    await registrarEjecucion({
      organizacionId: usuario.organizacion_id,
      usuarioId: usuario.id,
      agenteId: rows[0].id_agente,
      agenteCodigo: codigo,
      accion,
      resultado: [400, 403, 429].includes(error.status) ? 'rechazado' : 'error',
      duracionMs: Date.now() - inicio,
    });
    throw error;
  }

  let resultado = salida;
  if (salida.delegacion) {
    const respuesta = await ejecutar({
      ...salida.delegacion,
      usuario,
      profundidad: profundidad + 1,
      visitados: siguientesVisitados,
    });
    resultado = {
      agente: codigo,
      intencion: salida.intencion,
      delegacion: salida.delegacion.agente,
      respuesta,
    };
  }
  if (resultado && typeof resultado === 'object' && !resultado.siguientes_pasos) {
    resultado.siguientes_pasos = sugerirSiguientesPasos(codigo, { parametros });
  }

  let ia;
  try {
    ia = await agenteResponder.generar(codigo, accion, resultado, {
      organizacionId: usuario.organizacion_id,
      usuarioId: usuario.id,
      modo: parametros.modo,
    });
  } catch (error) {
    await registrarEjecucion({
      organizacionId: usuario.organizacion_id,
      usuarioId: usuario.id,
      agenteId: rows[0].id_agente,
      agenteCodigo: codigo,
      accion,
      resultado: 'error',
      duracionMs: Date.now() - inicio,
    });
    throw error;
  }

  await registrarEjecucion({
    organizacionId: usuario.organizacion_id,
    usuarioId: usuario.id,
    agenteId: rows[0].id_agente,
    agenteCodigo: codigo,
    accion,
    resultado: 'correcto',
    duracionMs: Date.now() - inicio,
  });

  return { ...resultado, ia };
}

async function consultarEjecuciones({ organizacionId, codigos, resultado, limit }) {
  const condiciones = ['b.organizacion_id = $1'];
  const params = [organizacionId];
  if (codigos?.length) {
    params.push(codigos);
    condiciones.push(`a.codigo = ANY($${params.length}::text[])`);
  }
  if (resultado) {
    params.push(resultado);
    condiciones.push(`b.resultado = $${params.length}`);
  }
  params.push(limit);
  const { rows } = await db.query(
    `SELECT b.id,
            a.codigo AS agente,
            a.nombre AS agente_nombre,
            b.entrada_resumen,
            b.salida_resumen,
            b.resultado,
            b.duracion_ms,
            b.fecha
     FROM bitacora_agente AS b
     JOIN agentes AS a ON a.id_agente = b.id_agente
     WHERE ${condiciones.join(' AND ')}
     ORDER BY b.fecha DESC
     LIMIT $${params.length}`,
    params
  );
  return rows;
}

function resolverAgente(codigo) {
  if (agentes[codigo]) return { codigo, definicion: agentes[codigo] };
  const heredado = Object.entries(agentes).find(([, definicion]) => definicion.codigoDb === codigo);
  if (!heredado) return null;
  return { codigo: heredado[0], definicion: heredado[1] };
}

function leerFiltrosEjecucion(query = {}) {
  const limite = Number.parseInt(query.limit, 10);
  return {
    resultado: query.resultado,
    limit: Number.isInteger(limite) ? Math.min(Math.max(limite, 1), 100) : 25,
  };
}

async function listarEjecuciones(req, res, next) {
  try {
    let codigos = null;
    if (req.query.agente) {
      const encontrado = resolverAgente(req.query.agente);
      if (!encontrado) throw crearError('Agente no encontrado.', 404);
      codigos = [encontrado.definicion.codigoDb || encontrado.codigo];
    }
    const rows = await consultarEjecuciones({
      organizacionId: req.usuario.organizacion_id,
      codigos,
      ...leerFiltrosEjecucion(req.query),
    });
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
}

async function listarEjecucionesAgente(req, res, next) {
  try {
    const encontrado = resolverAgente(req.params.codigo);
    if (!encontrado) throw crearError('Agente no encontrado.', 404);
    const effectiveRole = AGENT_ROLE_ALIASES[req.usuario.rol] || req.usuario.rol;
    if (!encontrado.definicion.roles.includes(effectiveRole)) {
      throw crearError('Su rol no tiene permiso para consultar este agente.', 403);
    }
    const rows = await consultarEjecuciones({
      organizacionId: req.usuario.organizacion_id,
      codigos: [encontrado.definicion.codigoDb || encontrado.codigo],
      ...leerFiltrosEjecucion(req.query),
    });
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
}

async function listar(req, res, next) {
  try {
    const entradas = Object.entries(agentes);
    const codigosDb = entradas.map(([codigo, definicion]) => definicion.codigoDb || codigo);
    const { rows } = await db.query(
      'SELECT codigo FROM agentes WHERE activo = true AND codigo = ANY($1::text[])',
      [[...new Set(codigosDb)]]
    );
    const activos = new Set(rows.map((row) => row.codigo));
    const disponibles = entradas
      .filter(([codigo, definicion]) => activos.has(definicion.codigoDb || codigo))
      .map(([codigo, definicion]) => ({
        codigo,
        nombre: definicion.nombre,
        proposito: definicion.proposito,
        roles_permitidos: rolesPublicos(definicion.roles),
      }));
    return res.json(disponibles);
  } catch (error) {
    return next(error);
  }
}

async function ejecutarAgente(req, res, next) {
  try {
    const { agente, accion, parametros = {} } = req.body;
    const resultado = await ejecutar({
      codigo: agente,
      accion,
      parametros,
      usuario: req.usuario,
    });
    return res.json(resultado);
  } catch (error) {
    return next(error);
  }
}

async function modelos(req, res, next) {
  try {
    const capacidades = estadoCapacidades();
    return res.json({
      proveedor: capacidades,
      capacidades: {
        chat: capacidades.configurado,
        vision: await disponibleVision({ proveedor: capacidades.proveedor }),
        imagen: await disponibleImagen({ proveedor: capacidades.proveedor }),
      },
      modelos_locales: [
        { nombre: clasificador.MODELO, uso: 'clasificación de intenciones y selección de agente' },
        { nombre: embeddings.MODELO, uso: 'búsqueda semántica de documentos y preguntas frecuentes' },
        { nombre: mapeoColumnas.MODELO, uso: 'sugerencia de mapeo de columnas CSV' },
        { nombre: pronostico.MODELO, uso: 'pronóstico lineal de series de ventas' },
        { nombre: ragDocumentos.MODELO, uso: 'recuperación de fragmentos de documentos internos' },
      ],
      clasificador: clasificador.descripcion(),
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listar, ejecutarAgente, modelos, listarEjecuciones, listarEjecucionesAgente };
