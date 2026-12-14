jest.mock('../../../src/services/ia/ragDocumentos', () => ({
  consultar: jest.fn(),
}));

const ragDocumentos = require('../../../src/services/ia/ragDocumentos');
const chatDocumentos = require('../../../src/services/agentes/chatDocumentos');

describe('Agente de chat con documentos', () => {
  beforeEach(() => ragDocumentos.consultar.mockReset());

  test('delega la consulta al RAG de la organización', async () => {
    const respuesta = {
      estado: 'respondido_con_fuentes',
      respuesta: 'Según «Manual»: ...',
      fuentes: [{ documento_id: 'd1', titulo: 'Manual' }],
    };
    ragDocumentos.consultar.mockResolvedValue(respuesta);

    const resultado = await chatDocumentos.ejecutar({
      organizacionId: 'org-id',
      accion: 'consultar',
      parametros: { pregunta: '¿Cómo solicito vacaciones?' },
    });

    expect(resultado).toBe(respuesta);
    expect(ragDocumentos.consultar).toHaveBeenCalledWith('org-id', '¿Cómo solicito vacaciones?');
  });

  test('valida la pregunta antes de consultar', async () => {
    await expect(chatDocumentos.ejecutar({
      organizacionId: 'org-id',
      accion: 'consultar',
      parametros: { pregunta: 'x' },
    })).rejects.toThrow();
    expect(ragDocumentos.consultar).not.toHaveBeenCalled();
  });
});
