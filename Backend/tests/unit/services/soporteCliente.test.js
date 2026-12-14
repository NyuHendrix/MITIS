const soporte = require('../../../src/services/agentes/soporteCliente');

describe('Asistente de soporte', () => {
  test('responde preguntas frecuentes con tema y confianza locales', async () => {
    const resultado = await soporte.ejecutar({
      accion: 'responder',
      parametros: { pregunta: '¿Cómo protege MITIS mis datos personales?' },
    });

    expect(resultado.tema).toBe('consentimiento');
    expect(resultado.confianza).toBeGreaterThanOrEqual(soporte.UMBRAL_FAQ);
    expect(resultado.escalar_a_humano).toBe(false);
    expect(resultado.modelo).toBe(soporte.MODELO);
  });

  test('escala a soporte humano cuando la consulta no está en la guía', async () => {
    const resultado = await soporte.ejecutar({
      accion: 'responder',
      parametros: { pregunta: '¿Cuál es la receta del arroz con pollo?' },
    });

    expect(resultado.escalar_a_humano).toBe(true);
    expect(resultado.tema).toBeUndefined();
    expect(resultado.motivo).toContain('soporte humano');
  });

  test('rechaza acciones no soportadas', async () => {
    await expect(soporte.ejecutar({ accion: 'borrar', parametros: { pregunta: 'hola' } }))
      .rejects.toThrow();
  });
});
