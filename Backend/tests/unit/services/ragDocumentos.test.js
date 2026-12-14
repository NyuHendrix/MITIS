jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const db = require('../../../src/config/db');
const rag = require('../../../src/services/ia/ragDocumentos');

describe('RAG de documentos internos', () => {
  beforeEach(() => db.query.mockReset());

  test('responde con citas textuales cuando encuentra fragmentos relevantes', () => {
    const resultado = rag.responderPregunta([
      {
        id: 'd1',
        titulo: 'Manual de vacaciones',
        contenido: 'Las vacaciones se solicitan con quince días de anticipación.',
      },
    ], 'días de vacaciones');

    expect(resultado.estado).toBe('respondido_con_fuentes');
    expect(resultado.respuesta).toContain('Manual de vacaciones');
    expect(resultado.fuentes[0]).toMatchObject({
      documento_id: 'd1',
      titulo: 'Manual de vacaciones',
      posicion: 0,
    });
    expect(resultado.aviso).toContain('verifique el documento original');
  });

  test('informa cuando no hay documentos indexados', () => {
    const resultado = rag.responderPregunta([], 'vacaciones');
    expect(resultado.estado).toBe('sin_documentos_indexados');
    expect(resultado.fuentes).toEqual([]);
  });

  test('informa cuando ningún fragmento supera el umbral', () => {
    const resultado = rag.responderPregunta([
      { id: 'd1', titulo: 'Política de gastos', contenido: 'Los viajes requieren comprobante fiscal.' },
    ], 'fotosíntesis clorofila');

    expect(resultado.estado).toBe('sin_coincidencias');
    expect(resultado.fuentes).toEqual([]);
  });

  test('consulta solo documentos activos de la organización', async () => {
    db.query.mockResolvedValue({
      rows: [{ id: 'd1', titulo: 'Manual', contenido: 'Procedimiento de vacaciones.' }],
    });

    const resultado = await rag.consultar('org-id', 'vacaciones');

    expect(resultado.estado).toBe('respondido_con_fuentes');
    expect(db.query.mock.calls[0][0]).toContain('FROM documentos_conocimiento');
    expect(db.query.mock.calls[0][0]).toContain('organizacion_id = $1 AND activo = true');
    expect(db.query.mock.calls[0][1]).toEqual(['org-id', rag.MAX_DOCUMENTOS]);
  });
});
