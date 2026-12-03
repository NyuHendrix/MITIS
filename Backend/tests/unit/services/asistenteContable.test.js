jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const db = require('../../../src/config/db');
const asistenteContable = require('../../../src/services/agentes/asistenteContable');

describe('Asistente contable', () => {
  beforeEach(() => db.query.mockReset());

  test('calcula un cierre bruto preliminar y señala costos faltantes', async () => {
    db.query.mockResolvedValue({
      rows: [{
        cantidad_ventas: '3',
        ingresos_registrados: '1000.00',
        costo_directo_conocido: '400.00',
        ventas_sin_costo: '1',
      }],
    });

    const cierre = await asistenteContable.ejecutar({
      organizacionId: '26fa0e0a-3730-4708-a7f9-26266a9bd6c2',
      accion: 'cierre_preliminar',
      parametros: { desde: '2026-01-01', hasta: '2026-01-31' },
    });

    expect(cierre.datos).toMatchObject({
      ingresos_registrados: 1000,
      costo_directo_conocido: 400,
      margen_bruto_conocido: 600,
      ventas_sin_costo: 1,
    });
    expect(cierre.revision_profesional_requerida).toBe(true);
    expect(db.query.mock.calls[0][1]).toEqual([
      '26fa0e0a-3730-4708-a7f9-26266a9bd6c2',
      '2026-01-01',
      '2026-01-31',
    ]);
  });

  test('rechaza un periodo invertido antes de consultar la base', async () => {
    await expect(asistenteContable.ejecutar({
      organizacionId: '26fa0e0a-3730-4708-a7f9-26266a9bd6c2',
      accion: 'cierre_preliminar',
      parametros: { desde: '2026-02-01', hasta: '2026-01-01' },
    })).rejects.toMatchObject({ status: 400 });
    expect(db.query).not.toHaveBeenCalled();
  });
});
