jest.mock('../../../src/config/env', () => ({
  bccrEmail: 'test@test.com',
  bccrToken: 'token123',
}));

const { obtenerTipoCambioCompra } = require('../../../src/services/integraciones/bccr');

describe('BCCR Service', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  test('debe lanzar error si la respuesta no es OK', async () => {
    global.fetch.mockResolvedValue({ ok: false });
    await expect(obtenerTipoCambioCompra('01/01/2026', '02/01/2026')).rejects.toThrow(
      'Error al consultar BCCR'
    );
  });
});