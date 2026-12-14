const mapeoCsv = require('../../../src/services/agentes/mapeoCsv');

describe('Agente de mapeo CSV', () => {
  test('devuelve sugerencias, faltantes y advertencia de revisión sin almacenar el archivo', async () => {
    const resultado = await mapeoCsv.ejecutar({
      accion: 'sugerir',
      parametros: { encabezados: ['Fecha Venta', 'Cant', 'Total', 'Ruido'] },
    });

    expect(resultado.mapeo.map((fila) => fila.campo)).toEqual(expect.arrayContaining([
      'fecha_venta',
      'cantidad',
      'precio_total',
    ]));
    expect(resultado.sin_mapear).toEqual(['Ruido']);
    expect(resultado.aviso).toContain('revise cada asignación');
  });

  test('rechaza parámetros sin encabezados válidos', async () => {
    await expect(mapeoCsv.ejecutar({ accion: 'sugerir', parametros: { encabezados: [] } }))
      .rejects.toThrow();
  });

  test('rechaza acciones no soportadas', async () => {
    await expect(mapeoCsv.ejecutar({ accion: 'importar', parametros: { encabezados: ['Total'] } }))
      .rejects.toThrow();
  });
});
