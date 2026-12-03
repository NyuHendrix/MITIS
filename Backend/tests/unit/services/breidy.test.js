jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const breidy = require('../../../src/services/agentes/breidy');

describe('Breidy agente', () => {
  test('deriva al asistente contable sin requerir un proveedor de IA', async () => {
    const resultado = await breidy.ejecutar({
      accion: 'interpretar',
      parametros: { pregunta: '¿Qué tareas hace un contador público autorizado?' },
    });

    expect(resultado.delegacion).toEqual({
      agente: 'asistente_contable',
      accion: 'alcance',
      parametros: {},
    });
  });

  test('usa fechas incluidas en la pregunta al delegar un reporte', async () => {
    const resultado = await breidy.ejecutar({
      accion: 'interpretar',
      parametros: { pregunta: 'Resume las ventas del 2026-01-01 al 2026-01-31' },
    });

    expect(resultado.delegacion).toEqual({
      agente: 'analista_reportes',
      accion: 'resumen',
      parametros: { desde: '2026-01-01', hasta: '2026-01-31' },
    });
  });
});
