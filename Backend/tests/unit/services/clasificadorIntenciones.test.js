const clasificador = require('../../../src/services/ia/clasificadorIntenciones');

describe('Clasificador de intenciones', () => {
  test('selecciona el agente esperado para preguntas claras', () => {
    expect(clasificador.clasificarAgente('sugiere el mapeo de columnas de mi csv').agente).toBe('mapeo_csv');
    expect(clasificador.clasificarAgente('busca en los documentos internos de la empresa').agente).toBe('chat_documentos');
    expect(clasificador.clasificarAgente('valida esta factura').agente).toBe('lector_facturas');
  });

  test('clasifica consultas de análisis de ventas', () => {
    expect(clasificador.clasificarConsulta('top 5 productos mas vendidos').intencion).toBe('productos_mas_vendidos');
    expect(clasificador.clasificarConsulta('margen por producto').intencion).toBe('margen_por_producto');
  });

  test('devuelve null cuando la confianza es insuficiente', () => {
    expect(clasificador.clasificarAgente('hola buenos dias').agente).toBeNull();
    expect(clasificador.clasificarConsulta('hola').intencion).toBeNull();
  });

  test('describe el modelo y las categorías entrenadas', () => {
    const descripcion = clasificador.descripcion();
    expect(descripcion.modelo).toMatch(/^local:/);
    expect(descripcion.categorias_agentes).toEqual(expect.arrayContaining(['mapeo_csv', 'chat_documentos']));
    expect(descripcion.categorias_consultas).toContain('ventas_por_periodo');
  });
});
