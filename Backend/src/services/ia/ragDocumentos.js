const db = require('../../config/db');
const { crearIndice } = require('./modelosLocal/embeddings');

const MODELO = 'local:rag-embeddings-v1';
const MAX_DOCUMENTOS = 200;
const LIMITE_FRAGMENTOS = 3;
const UMBRAL_RELEVANCIA = 0.12;

async function cargarDocumentos(organizacionId) {
  const { rows } = await db.query(
    `SELECT id, titulo, contenido
     FROM documentos_conocimiento
     WHERE organizacion_id = $1 AND activo = true
     ORDER BY actualizado_en DESC
     LIMIT $2`,
    [organizacionId, MAX_DOCUMENTOS]
  );
  return rows;
}

function responderPregunta(documentos, pregunta) {
  if (!documentos.length) {
    return {
      estado: 'sin_documentos_indexados',
      respuesta: 'No hay documentos internos indexados para responder con citas verificables.',
      fuentes: [],
      aviso: 'El repositorio no tiene documentos activos para esta organización; no se consultan fuentes externas.',
      modelo: MODELO,
    };
  }

  const indice = crearIndice();
  const cantidadFragmentos = indice.indexar(documentos);
  const coincidencias = indice.buscar(pregunta, {
    limite: LIMITE_FRAGMENTOS,
    umbral: UMBRAL_RELEVANCIA,
  });

  if (!coincidencias.length) {
    return {
      estado: 'sin_coincidencias',
      respuesta: 'No encontré fragmentos suficientemente relacionados en los documentos internos.',
      fuentes: [],
      aviso: `Se buscó en ${documentos.length} documento(s) y ${cantidadFragmentos} fragmento(s) sin coincidencias relevantes.`,
      modelo: MODELO,
    };
  }

  const primera = coincidencias[0];
  return {
    estado: 'respondido_con_fuentes',
    respuesta: `Según «${primera.titulo}»: ${primera.fragmento}`,
    fuentes: coincidencias,
    aviso: 'La respuesta cita fragmentos textuales de documentos internos autorizados; verifique el documento original antes de tomar decisiones.',
    modelo: MODELO,
  };
}

async function consultar(organizacionId, pregunta) {
  const documentos = await cargarDocumentos(organizacionId);
  return responderPregunta(documentos, pregunta);
}

module.exports = {
  MODELO,
  MAX_DOCUMENTOS,
  LIMITE_FRAGMENTOS,
  UMBRAL_RELEVANCIA,
  cargarDocumentos,
  responderPregunta,
  consultar,
};
