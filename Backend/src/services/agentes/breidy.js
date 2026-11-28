const { chatCompletion } = require('../ia/provider');
const consultaDeterminista = require('../consultaDeterminista.service');
const { TONO_SERENO } = require('../../config/constants');

const PROMPT_SISTEMA = `
Eres Breidy, el orquestador de la red de agentes de MITIS.
Tu única tarea es interpretar la consulta del usuario y mapearla a una de las siguientes intenciones:
1. ventas_por_periodo
2. productos_mas_vendidos
3. margen_por_producto
4. ventas_por_vendedor
5. tendencia_mensual

Responde únicamente con un objeto JSON con las claves:
- intencion (string)
- parametros (objeto con desde, hasta, limite, anio, etc., según corresponda)

No inventes datos. No agregues explicaciones fuera del JSON.
`.trim();

async function procesarConsulta(organizacionId, pregunta) {
  let intencionData;
  try {
    const respuestaIA = await chatCompletion([
      { role: 'system', content: PROMPT_SISTEMA },
      { role: 'user', content: pregunta },
    ]);
    intencionData = JSON.parse(respuestaIA);
  } catch (err) {
    // Modo determinista: si la IA falla, se intenta una coincidencia básica
    return {
      modo: 'determinista',
      aviso: TONO_SERENO.MODO_DETERMINISTA,
      mensaje: 'No fue posible interpretar la consulta con IA. Utilice una de las consultas base disponibles.',
    };
  }

  const { intencion, parametros = {} } = intencionData;
  let datos;

  switch (intencion) {
    case 'ventas_por_periodo':
      datos = await consultaDeterminista.ventasPorPeriodo(
        organizacionId,
        parametros.desde,
        parametros.hasta
      );
      break;
    case 'productos_mas_vendidos':
      datos = await consultaDeterminista.productosMasVendidos(
        organizacionId,
        parametros.limite
      );
      break;
    case 'margen_por_producto':
      datos = await consultaDeterminista.margenPorProducto(organizacionId);
      break;
    case 'ventas_por_vendedor':
      datos = await consultaDeterminista.ventasPorVendedor(
        organizacionId,
        parametros.desde,
        parametros.hasta
      );
      break;
    case 'tendencia_mensual':
      datos = await consultaDeterminista.tendenciaMensual(
        organizacionId,
        parametros.anio
      );
      break;
    default:
      return {
        modo: 'determinista',
        aviso: 'Intención no reconocida. Se muestran las consultas base disponibles.',
        mensaje: 'No se pudo determinar la consulta solicitada.',
      };
  }

  return {
    modo: 'ia',
    intencion,
    datos,
    evidence_json: { fuente: 'PostgreSQL', tablas: ['ventas', 'productos', 'usuarios'], consulta: intencion },
  };
}

module.exports = { procesarConsulta };