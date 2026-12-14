jest.mock('../../../src/config/env', () => ({
  aiProvider: 'kimi',
  aiApiKey: 'test-key',
}));
jest.mock('../../../src/services/ia/provider', () => ({
  chatCompletion: jest.fn().mockResolvedValue('Respuesta breve.'),
}));
jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const env = require('../../../src/config/env');
const db = require('../../../src/config/db');
const { chatCompletion } = require('../../../src/services/ia/provider');
const agentResponder = require('../../../src/services/ia/agentResponder');

describe('Redacción de respuestas de agentes', () => {
  beforeEach(() => {
    env.aiProvider = 'kimi';
    env.aiApiKey = 'test-key';
    chatCompletion.mockClear();
    db.query.mockReset();
  });

  test('envía a Kimi solo el estado agregado de cumplimiento, sin identificadores personales', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 'consent-id' }] });
    const result = await agentResponder.generar('cumplimiento', 'consultar_estado', {
      solo_lectura: true,
      consentimientos: [{
        usuario_id: 'private-user-id',
        finalidad: 'dato privado',
        otorgado: true,
      }],
    }, { organizacionId: 'org-id', usuarioId: 'user-id' });

    expect(result).toEqual({ proveedor: 'kimi', estado: 'correcto', respuesta: 'Respuesta breve.' });
    const payload = JSON.parse(chatCompletion.mock.calls[0][0][1].content);
    expect(payload.hechos).toEqual({ cantidad_consentimientos: 1, solo_lectura: true });
    expect(JSON.stringify(payload)).not.toContain('private-user-id');
    expect(db.query.mock.calls[0][1]).toEqual(['org-id', 'user-id']);
  });

  test('marca Kimi no configurado sin llamar al proveedor ni consultar consentimiento', async () => {
    env.aiApiKey = '';

    await expect(agentResponder.generar('asistente_soporte', 'responder', {
      respuesta: 'Guía disponible.',
    }, { organizacionId: 'org-id', usuarioId: 'user-id' })).resolves.toEqual({
      proveedor: 'kimi',
      estado: 'no_configurada',
    });
    expect(chatCompletion).not.toHaveBeenCalled();
    expect(db.query).not.toHaveBeenCalled();
  });

  test('no envía datos a Kimi cuando el usuario no ha consentido', async () => {
    db.query.mockResolvedValue({ rows: [] });

    await expect(agentResponder.generar('analista_reportes', 'resumen', {}, {
      organizacionId: 'org-id',
      usuarioId: 'user-id',
    })).resolves.toEqual({ proveedor: 'kimi', estado: 'consentimiento_requerido' });
    expect(chatCompletion).not.toHaveBeenCalled();
  });
});
