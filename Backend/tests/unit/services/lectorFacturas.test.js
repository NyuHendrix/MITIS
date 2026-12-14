jest.mock('../../../src/config/env', () => ({
  aiProvider: 'groq',
  aiModel: '',
  aiApiKey: 'test-key',
}));
jest.mock('../../../src/services/ia/consentimiento', () => ({
  tieneConsentimientoIa: jest.fn(),
}));
jest.mock('../../../src/services/ia/provider', () => {
  const actual = jest.requireActual('../../../src/services/ia/provider');
  return {
    visionCompletion: jest.fn(),
    disponibleVision: jest.fn(),
    estadoCapacidades: jest.fn(),
    extraerJson: actual.extraerJson,
  };
});

const { tieneConsentimientoIa } = require('../../../src/services/ia/consentimiento');
const {
  visionCompletion,
  disponibleVision,
  estadoCapacidades,
} = require('../../../src/services/ia/provider');
const lectorFacturas = require('../../../src/services/agentes/lectorFacturas');

const IMAGEN = 'A'.repeat(80);
const FACTURA_VALIDA = {
  emisor: 'Comercio S.A.',
  identificacion_emisor: '3-101-123456',
  receptor: 'Cliente Ejemplo',
  numero: 'F-001',
  fecha: '2026-01-15',
  moneda: 'CRC',
  subtotal: 1000,
  impuestos: 130,
  total: 1130,
  lineas: [{ descripcion: 'Servicio', cantidad: 1, precio_unitario: 1000, total: 1000 }],
};

describe('Lector de facturas', () => {
  beforeEach(() => {
    tieneConsentimientoIa.mockReset().mockResolvedValue(true);
    visionCompletion.mockReset();
    disponibleVision.mockReset().mockReturnValue(true);
    estadoCapacidades.mockReset().mockReturnValue({
      proveedor: 'groq',
      modeloVision: 'modelo-vision-demo',
    });
  });

  test('valida consistencia aritmética de una factura estructurada', async () => {
    const resultado = await lectorFacturas.ejecutar({
      accion: 'validar',
      parametros: { factura: FACTURA_VALIDA },
    });
    expect(resultado.estado).toBe('validada_estructuralmente');
    expect(resultado.persistida).toBe(false);

    const inconsistente = await lectorFacturas.ejecutar({
      accion: 'validar',
      parametros: { factura: { ...FACTURA_VALIDA, total: 9999 } },
    });
    expect(inconsistente.estado).toBe('requiere_revision');
    expect(inconsistente.diferencias).toContain('El subtotal más los impuestos no coincide con el total declarado.');
  });

  test('extrae datos con visión y siempre exige revisión humana sin persistir', async () => {
    visionCompletion.mockResolvedValue(JSON.stringify(FACTURA_VALIDA));

    const resultado = await lectorFacturas.ejecutar({
      organizacionId: 'org-id',
      usuarioId: 'user-id',
      accion: 'extraer',
      parametros: { imagen_base64: IMAGEN, tipo_imagen: 'image/png' },
    });

    expect(resultado).toMatchObject({
      estado: 'requiere_revision',
      consistencia: 'validada_estructuralmente',
      persistida: false,
      requiere_revision_humana: true,
      proveedor: 'groq',
      modelo: 'modelo-vision-demo',
    });
    expect(resultado.factura).toMatchObject({ numero: 'F-001', total: 1130 });
    expect(resultado.aviso).toContain('revisión humana');
    expect(tieneConsentimientoIa).toHaveBeenCalledWith('org-id', 'user-id');
    expect(visionCompletion.mock.calls[0][0].imagenes[0]).toEqual({
      base64: IMAGEN,
      tipo: 'image/png',
    });
  });

  test('no envía la imagen al proveedor sin consentimiento', async () => {
    tieneConsentimientoIa.mockResolvedValue(false);

    const resultado = await lectorFacturas.ejecutar({
      organizacionId: 'org-id',
      usuarioId: 'user-id',
      accion: 'extraer',
      parametros: { imagen_base64: IMAGEN },
    });

    expect(resultado.estado).toBe('consentimiento_requerido');
    expect(resultado.persistida).toBe(false);
    expect(resultado.requiere_revision_humana).toBe(true);
    expect(visionCompletion).not.toHaveBeenCalled();
  });

  test('responde 503 cuando no hay modelo de visión disponible', async () => {
    disponibleVision.mockReturnValue(false);

    await expect(lectorFacturas.ejecutar({
      organizacionId: 'org-id',
      usuarioId: 'user-id',
      accion: 'extraer',
      parametros: { imagen_base64: IMAGEN },
    })).rejects.toMatchObject({ status: 503 });
  });

  test('marca esquema incompleto cuando el modelo omite campos obligatorios', async () => {
    visionCompletion.mockResolvedValue(JSON.stringify({ emisor: 'Solo emisor' }));

    const resultado = await lectorFacturas.ejecutar({
      organizacionId: 'org-id',
      usuarioId: 'user-id',
      accion: 'extraer',
      parametros: { imagen_base64: IMAGEN },
    });

    expect(resultado.estado).toBe('requiere_revision');
    expect(resultado.consistencia).toBe('esquema_incompleto');
    expect(resultado.requiere_revision_humana).toBe(true);
    expect(resultado.diferencias.length).toBeGreaterThan(0);
  });
});
