const { vectorizar, similitudCoseno } = require('./modelosLocal/embeddings');
const { normalizar } = require('./modelosLocal/texto');

const MODELO = 'local:embeddings-mapeo-columnas-v1';
const UMBRAL_COLUMNA = 0.28;

const CAMPOS_VENTAS = [
  {
    campo: 'fecha_venta',
    sinonimos: ['fecha', 'fecha venta', 'fecha transaccion', 'fecha de venta', 'fecha factura', 'dia'],
  },
  {
    campo: 'nombre_producto',
    sinonimos: ['producto', 'prod', 'nombre producto', 'nombre del producto', 'descripcion', 'articulo', 'sku'],
  },
  {
    campo: 'cantidad',
    sinonimos: ['cantidad', 'cant', 'unidades', 'unidades vendidas', 'cantidad vendida', 'cant vendida'],
  },
  {
    campo: 'precio_unitario',
    sinonimos: ['precio unitario', 'precio unit', 'precio', 'valor unitario', 'precio por unidad'],
  },
  {
    campo: 'precio_total',
    sinonimos: ['precio total', 'total', 'monto', 'importe', 'ingreso', 'total vendido', 'venta total'],
  },
  {
    campo: 'costo_unitario',
    sinonimos: ['costo unitario', 'costo', 'costo unit', 'costo por unidad'],
  },
  {
    campo: 'metodo_pago',
    sinonimos: ['metodo pago', 'metodo de pago', 'forma de pago', 'medio de pago', 'canal', 'pago'],
  },
  {
    campo: 'vendedor',
    sinonimos: ['vendedor', 'vendido por', 'empleado', 'agente', 'usuario', 'correo'],
  },
];

const VECTORES_CAMPOS = CAMPOS_VENTAS.map((item) => ({
  campo: item.campo,
  sinonimos: item.sinonimos,
  vectores: item.sinonimos.map((sinonimo) => vectorizar(sinonimo)),
}));

const CAMPOS_EXACTOS = new Map();
for (const item of CAMPOS_VENTAS) {
  for (const sinonimo of item.sinonimos) {
    CAMPOS_EXACTOS.set(normalizar(sinonimo), item.campo);
  }
}

function mejorCoincidencia(encabezado) {
  const clave = normalizar(encabezado);
  if (CAMPOS_EXACTOS.has(clave)) {
    return {
      campo: CAMPOS_EXACTOS.get(clave),
      puntaje: 1,
      sinonimo: encabezado,
    };
  }
  const vector = vectorizar(encabezado);
  let mejor = { campo: null, puntaje: 0, sinonimo: null };
  for (const item of VECTORES_CAMPOS) {
    item.sinonimos.forEach((sinonimo, indice) => {
      const similitud = similitudCoseno(vector, item.vectores[indice]);
      if (similitud > mejor.puntaje) {
        mejor = { campo: item.campo, puntaje: similitud, sinonimo };
      }
    });
  }
  return mejor;
}

function sugerirMapeo(encabezados = [], { umbral = UMBRAL_COLUMNA } = {}) {
  const columnas = encabezados.map((encabezado) => String(encabezado).trim()).filter(Boolean);
  const candidatos = [];

  columnas.forEach((columna, indice) => {
    const mejor = mejorCoincidencia(columna);
    if (mejor.campo && mejor.puntaje >= umbral) {
      candidatos.push({
        indice,
        columna,
        campo: mejor.campo,
        confianza: Math.round(mejor.puntaje * 100) / 100,
        sinonimo_mas_cercano: mejor.sinonimo,
      });
    }
  });

  candidatos.sort((a, b) => b.confianza - a.confianza || a.indice - b.indice);
  const columnasUsadas = new Set();
  const camposUsados = new Set();
  const asignados = [];

  for (const candidato of candidatos) {
    if (columnasUsadas.has(candidato.indice) || camposUsados.has(candidato.campo)) continue;
    columnasUsadas.add(candidato.indice);
    camposUsados.add(candidato.campo);
    asignados.push(candidato);
  }
  asignados.sort((a, b) => a.indice - b.indice);

  return {
    modelo: MODELO,
    mapeo: asignados.map((item) => ({
      columna: item.columna,
      campo: item.campo,
      confianza: item.confianza,
      sinonimo_mas_cercano: item.sinonimo_mas_cercano,
    })),
    faltantes: CAMPOS_VENTAS
      .map((item) => item.campo)
      .filter((campo) => !camposUsados.has(campo)),
    sin_mapear: columnas.filter((columna, indice) => !columnasUsadas.has(indice)),
  };
}

module.exports = {
  MODELO,
  UMBRAL_COLUMNA,
  CAMPOS_VENTAS,
  mejorCoincidencia,
  sugerirMapeo,
};
