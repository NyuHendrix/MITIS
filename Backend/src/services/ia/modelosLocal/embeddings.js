const { tokenizar } = require('./texto');

const MODELO = 'local:embeddings-hashing-v1';
const DIMENSIONES = 256;
const TAMANO_FRAGMENTO = 600;
const SOLAPAMIENTO = 80;

function hashCadena(texto) {
  let hash = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function caracteristicas(texto) {
  const resultado = [];
  for (const token of tokenizar(texto)) {
    resultado.push({ clave: `t:${token}`, peso: 1 });
    const conBordes = `^${token}$`;
    if (conBordes.length > 5) {
      for (let i = 0; i <= conBordes.length - 4; i += 1) {
        resultado.push({ clave: `c:${conBordes.slice(i, i + 4)}`, peso: 0.35 });
      }
    }
  }
  return resultado;
}

function vectorizar(texto, { dimensiones = DIMENSIONES } = {}) {
  const vector = new Array(dimensiones).fill(0);
  for (const feature of caracteristicas(texto)) {
    const indice = hashCadena(feature.clave) % dimensiones;
    vector[indice] += feature.peso;
  }
  let norma = 0;
  for (let i = 0; i < dimensiones; i += 1) {
    vector[i] = vector[i] > 0 ? 1 + Math.log(vector[i]) : 0;
    norma += vector[i] * vector[i];
  }
  norma = Math.sqrt(norma);
  if (norma > 0) {
    for (let i = 0; i < dimensiones; i += 1) vector[i] /= norma;
  }
  return vector;
}

function similitudCoseno(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let producto = 0;
  for (let i = 0; i < a.length; i += 1) producto += a[i] * b[i];
  return producto;
}

function dividirFragmentos(contenido, { tamano = TAMANO_FRAGMENTO, solapamiento = SOLAPAMIENTO } = {}) {
  const texto = String(contenido || '').trim();
  if (!texto) return [];
  const parrafos = texto
    .split(/\n\s*\n/)
    .map((parte) => parte.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const fragmentos = [];
  let actual = '';

  const cerrar = () => {
    if (actual.trim()) fragmentos.push(actual.trim());
    actual = '';
  };

  for (const parrafo of parrafos) {
    if (parrafo.length > tamano) {
      cerrar();
      const palabras = parrafo.split(' ');
      let inicio = 0;
      while (inicio < palabras.length) {
        let longitud = 0;
        let fin = inicio;
        while (fin < palabras.length) {
          const candidato = longitud + palabras[fin].length + (fin > inicio ? 1 : 0);
          if (candidato > tamano && fin > inicio) break;
          longitud = candidato;
          fin += 1;
        }
        fragmentos.push(palabras.slice(inicio, fin).join(' '));
        if (fin >= palabras.length) break;
        let retroceso = 0;
        let acumulado = 0;
        let posicion = fin - 1;
        while (posicion > inicio && acumulado < solapamiento) {
          acumulado += palabras[posicion].length + 1;
          retroceso += 1;
          posicion -= 1;
        }
        inicio = retroceso > 0 ? fin - retroceso : fin;
      }
      continue;
    }
    const candidato = actual ? `${actual} ${parrafo}` : parrafo;
    if (candidato.length > tamano) {
      cerrar();
      actual = parrafo;
    } else {
      actual = candidato;
    }
  }
  cerrar();
  return fragmentos;
}

function crearIndice({ dimensiones = DIMENSIONES, tamano = TAMANO_FRAGMENTO, solapamiento = SOLAPAMIENTO } = {}) {
  const fragmentos = [];
  return {
    indexar(documentos = []) {
      fragmentos.length = 0;
      for (const documento of documentos) {
        const partes = dividirFragmentos(documento.contenido, { tamano, solapamiento });
        partes.forEach((fragmento, posicion) => {
          fragmentos.push({
            documento_id: documento.id,
            titulo: documento.titulo,
            posicion,
            fragmento,
            vector: vectorizar(`${documento.titulo || ''} ${fragmento}`, { dimensiones }),
          });
        });
      }
      return fragmentos.length;
    },

    buscar(consulta, { limite = 3, umbral = 0.12 } = {}) {
      const vectorConsulta = vectorizar(consulta, { dimensiones });
      return fragmentos
        .map((item) => ({
          documento_id: item.documento_id,
          titulo: item.titulo,
          posicion: item.posicion,
          fragmento: item.fragmento,
          puntaje: similitudCoseno(vectorConsulta, item.vector),
        }))
        .filter((item) => item.puntaje >= umbral)
        .sort((a, b) => b.puntaje - a.puntaje)
        .slice(0, limite)
        .map((item) => ({
          documento_id: item.documento_id,
          titulo: item.titulo,
          posicion: item.posicion,
          fragmento: item.fragmento,
          puntaje: Math.round(item.puntaje * 1000) / 1000,
        }));
    },
  };
}

module.exports = {
  MODELO,
  DIMENSIONES,
  TAMANO_FRAGMENTO,
  SOLAPAMIENTO,
  hashCadena,
  vectorizar,
  similitudCoseno,
  dividirFragmentos,
  crearIndice,
};
