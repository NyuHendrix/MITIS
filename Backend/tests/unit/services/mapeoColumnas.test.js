const { sugerirMapeo, mejorCoincidencia } = require('../../../src/services/ia/mapeoColumnas');

describe('Sugerencia de mapeo de columnas CSV', () => {
  test('mapea encabezados frecuentes a los campos de ventas', () => {
    const resultado = sugerirMapeo(['Fecha Venta', 'Prod', 'Cant', 'Total', 'Forma de Pago', 'Comentario']);

    expect(resultado.mapeo.map((fila) => fila.campo)).toEqual(expect.arrayContaining([
      'fecha_venta',
      'nombre_producto',
      'cantidad',
      'precio_total',
      'metodo_pago',
    ]));
    expect(resultado.sin_mapear).toContain('Comentario');
    expect(resultado.faltantes).toEqual(expect.arrayContaining(['precio_unitario', 'costo_unitario', 'vendedor']));
    expect(resultado.modelo).toBe('local:embeddings-mapeo-columnas-v1');
  });

  test('no asigna dos columnas al mismo campo', () => {
    const resultado = sugerirMapeo(['Total', 'Precio Total']);
    const campos = resultado.mapeo.map((fila) => fila.campo);
    expect(new Set(campos).size).toBe(campos.length);
    expect(resultado.sin_mapear).toHaveLength(1);
  });

  test('deja sin mapear las columnas que no superan el umbral', () => {
    expect(mejorCoincidencia('xyzzy').puntaje).toBeLessThan(0.9);
    const resultado = sugerirMapeo(['xyzzy'], { umbral: 0.9 });
    expect(resultado.mapeo).toEqual([]);
    expect(resultado.sin_mapear).toEqual(['xyzzy']);
  });
});
