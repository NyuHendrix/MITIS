const { tokenizar } = require('./texto');

class ClasificadorNaiveBayes {
  constructor({ alfa = 1 } = {}) {
    this.alfa = alfa;
    this.vocabulario = new Set();
    this.documentosPorCategoria = new Map();
    this.frecuencias = new Map();
    this.totalDocumentos = 0;
  }

  entrenar(ejemplos = []) {
    for (const ejemplo of ejemplos) {
      if (!ejemplo || !ejemplo.categoria) continue;
      const categoria = String(ejemplo.categoria);
      if (!this.frecuencias.has(categoria)) {
        this.frecuencias.set(categoria, { total: 0, porToken: new Map() });
        this.documentosPorCategoria.set(categoria, 0);
      }
      const registro = this.frecuencias.get(categoria);
      const tokens = tokenizar(ejemplo.texto);
      registro.total += tokens.length;
      this.documentosPorCategoria.set(categoria, this.documentosPorCategoria.get(categoria) + 1);
      this.totalDocumentos += 1;
      for (const token of tokens) {
        this.vocabulario.add(token);
        registro.porToken.set(token, (registro.porToken.get(token) || 0) + 1);
      }
    }
    return this;
  }

  categorias() {
    return [...this.documentosPorCategoria.keys()];
  }

  clasificar(texto) {
    const categorias = this.categorias();
    if (!categorias.length) {
      return { categoria: null, confianza: 0, probabilidades: {}, coincidencias: 0 };
    }
    const tokens = tokenizar(texto).filter((token) => this.vocabulario.has(token));
    if (!tokens.length) {
      return { categoria: null, confianza: 0, probabilidades: {}, coincidencias: 0 };
    }
    const tamanoVocabulario = Math.max(this.vocabulario.size, 1);
    const puntajes = categorias.map((categoria) => {
      const documentos = this.documentosPorCategoria.get(categoria);
      const registro = this.frecuencias.get(categoria);
      let log = Math.log(documentos / this.totalDocumentos);
      for (const token of tokens) {
        const frecuencia = registro.porToken.get(token) || 0;
        log += Math.log((frecuencia + this.alfa) / (registro.total + this.alfa * tamanoVocabulario));
      }
      return { categoria, log };
    });

    const maximo = Math.max(...puntajes.map((item) => item.log));
    const exponenciales = puntajes.map((item) => ({
      categoria: item.categoria,
      valor: Math.exp(item.log - maximo),
    }));
    const suma = exponenciales.reduce((total, item) => total + item.valor, 0) || 1;
    const probabilidades = {};
    for (const item of exponenciales) {
      probabilidades[item.categoria] = item.valor / suma;
    }
    const ordenadas = Object.entries(probabilidades).sort((a, b) => b[1] - a[1]);
    const [categoria, confianza] = ordenadas[0];
    return {
      categoria,
      confianza: Math.round(confianza * 1000) / 1000,
      probabilidades: Object.fromEntries(
        ordenadas.map(([nombre, valor]) => [nombre, Math.round(valor * 1000) / 1000])
      ),
      coincidencias: tokens.length,
    };
  }
}

module.exports = { ClasificadorNaiveBayes };
