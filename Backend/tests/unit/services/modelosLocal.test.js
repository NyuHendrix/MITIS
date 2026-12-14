const { tokenizar } = require('../../../src/services/ia/modelosLocal/texto');
const { ClasificadorNaiveBayes } = require('../../../src/services/ia/modelosLocal/naiveBayes');
const {
  crearIndice,
  vectorizar,
  similitudCoseno,
} = require('../../../src/services/ia/modelosLocal/embeddings');
const {
  regresionLineal,
  pronosticarSerie,
} = require('../../../src/services/ia/modelosLocal/pronostico');

describe('Modelos locales de IA', () => {
  test('tokeniza en español sin acentos ni palabras vacías', () => {
    expect(tokenizar('¿Cuáles fueron las ventas del período?')).toEqual(['fueron', 'venta', 'periodo']);
  });

  test('Naive Bayes clasifica categorías entrenadas y reporta confianza', () => {
    const clasificador = new ClasificadorNaiveBayes().entrenar([
      { categoria: 'ventas', texto: 'reporte de ventas por producto' },
      { categoria: 'ventas', texto: 'ingresos y margen de ventas' },
      { categoria: 'soporte', texto: 'ayuda para restablecer contraseña' },
      { categoria: 'soporte', texto: 'no puedo iniciar sesión' },
    ]);

    const ventas = clasificador.clasificar('ventas por producto');
    expect(ventas.categoria).toBe('ventas');
    expect(ventas.confianza).toBeGreaterThan(0.5);

    const soporte = clasificador.clasificar('contraseña inicio sesión');
    expect(soporte.categoria).toBe('soporte');
  });

  test('el índice de embeddings recupera el fragmento más related y respeta el umbral', () => {
    const indice = crearIndice();
    const cantidad = indice.indexar([
      { id: 'vacaciones', titulo: 'Manual de vacaciones', contenido: 'Las vacaciones se solicitan con quince días de anticipación.' },
      { id: 'gastos', titulo: 'Política de gastos', contenido: 'Los gastos de viaje requieren comprobante fiscal.' },
    ]);

    expect(cantidad).toBe(2);
    const resultados = indice.buscar('días de vacaciones', { limite: 1, umbral: 0.12 });
    expect(resultados).toHaveLength(1);
    expect(resultados[0].documento_id).toBe('vacaciones');
    expect(resultados[0].puntaje).toBeGreaterThanOrEqual(0.12);
    expect(indice.buscar('fotosíntesis clorofila', { umbral: 0.2 })).toEqual([]);
  });

  test('la similitud coseno es 1 para vectores idénticos y despreciable sin tokens compartidos', () => {
    const a = vectorizar('factura de venta');
    expect(similitudCoseno(a, a)).toBeCloseTo(1, 5);
    expect(Math.abs(similitudCoseno(vectorizar('vacaciones'), vectorizar('clorofila'))))
      .toBeLessThan(0.12);
  });

  test('el pronóstico proyecta la tendencia lineal con confiabilidad acotada', () => {
    expect(regresionLineal([10, 20, 30, 40])).toMatchObject({
      valido: true,
      pendiente: 10,
      intercepto: 10,
      r2: 1,
    });

    const resultado = pronosticarSerie([10, 20, 30, 40], { horizonte: 2 });
    expect(resultado.tendencia).toBe('creciente');
    expect(resultado.confiable).toBe(true);
    expect(resultado.pronostico).toEqual([
      { paso: 1, valor: 50 },
      { paso: 2, valor: 60 },
    ]);
  });

  test('el pronóstico no es confiable con muy pocos datos', () => {
    const resultado = pronosticarSerie([10, 20], { horizonte: 1 });
    expect(resultado.confiable).toBe(false);
    expect(resultado.pronostico).toHaveLength(1);
    expect(() => pronosticarSerie([1, 'x'])).toThrow('La serie contiene valores no numéricos.');
  });
});
