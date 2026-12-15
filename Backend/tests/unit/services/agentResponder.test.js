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
    expect(db.query.mock.calls[0][0]).toContain('FROM consentimientos');
    expect(db.query.mock.calls[0][0]).toContain("tipo = 'ai_recommendations'");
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

  test('normaliza alias del proveedor configurado', async () => {
    env.aiProvider = 'moonshot-ai';
    db.query.mockResolvedValue({ rows: [{ id: 'consent-id' }] });

    const result = await agentResponder.generar('cumplimiento', 'consultar_estado', {
      solo_lectura: true,
      consentimientos: [],
    }, { organizacionId: 'org-id', usuarioId: 'user-id' });

    expect(result.proveedor).toBe('kimi');
  });

  test('proyecta solo conteos de fuentes cuando el RAG respondió con documentos', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 'consent-id' }] });
    const salida = {
      estado: 'respondido_con_fuentes',
      respuesta: 'Texto literal extenso del documento.',
      fuentes: [
        { documento_id: 'd1', titulo: 'Manual de vacaciones', fragmento: 'fragmento privado', puntaje: 0.5 },
      ],
      aviso: 'Verifique el documento original.',
    };

    await agentResponder.generar('chat_documentos', 'consultar', salida, {
      organizacionId: 'org-id',
      usuarioId: 'user-id',
    });

    const payload = JSON.parse(chatCompletion.mock.calls[0][0][1].content);
    expect(payload.hechos).toEqual({
      estado: 'respondido_con_fuentes',
      cantidad_fuentes: 1,
      titulos_fuentes: ['Manual de vacaciones'],
      aviso: 'Verifique el documento original.',
    });
    expect(JSON.stringify(payload)).not.toContain('fragmento privado');
  });

  test('proyecta el mapeo CSV sin encabezados crudos del archivo', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 'consent-id' }] });

    await agentResponder.generar('mapeo_csv', 'sugerir', {
      mapeo: [{ columna: 'Fecha Venta', campo: 'fecha_venta', confianza: 1, sinonimo_mas_cercano: 'Fecha Venta' }],
      faltantes: ['vendedor'],
      sin_mapear: ['Comentario'],
      aviso: 'Revise cada asignación.',
    }, { organizacionId: 'org-id', usuarioId: 'user-id' });

    const payload = JSON.parse(chatCompletion.mock.calls[0][0][1].content);
    expect(payload.hechos).toEqual({
      columnas: [{ columna: 'Fecha Venta', campo: 'fecha_venta', confianza: 1 }],
      faltantes: ['vendedor'],
      sin_mapear: ['Comentario'],
      aviso: 'Revise cada asignación.',
    });
  });

  test('aplica el modo ejecutivo sin relajar el uso exclusivo de hechos', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 'consent-id' }] });

    await agentResponder.generar('analista_reportes', 'resumen', {}, {
      organizacionId: 'org-id',
      usuarioId: 'user-id',
      modo: 'ejecutivo',
    });

    const prompt = chatCompletion.mock.calls[0][0][0].content;
    expect(prompt).toContain('Comienza por la conclusión principal');
    expect(prompt).toContain('no inventes datos, citas ni recomendaciones');
  });

  test('resume los hechos del agente delegado por Breidy', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 'consent-id' }] });

    await agentResponder.generar('breidy', 'interpretar', {
      agente: 'breidy',
      intencion: 'resumen',
      delegacion: 'analista_reportes',
      respuesta: {
        periodo: { desde: '2026-01-01', hasta: '2026-01-31' },
        totales: { ingresos: 100, cantidad_ventas: 2 },
        desglose: [],
        ia: { estado: 'no_configurada' },
      },
    }, { organizacionId: 'org-id', usuarioId: 'user-id' });

    const payload = JSON.parse(chatCompletion.mock.calls[0][0][1].content);
    expect(payload.hechos).toEqual({
      intencion: 'resumen',
      agente_delegado: 'analista_reportes',
      resultado: {
        periodo: { desde: '2026-01-01', hasta: '2026-01-31' },
        totales: { ingresos: 100, cantidad_ventas: 2 },
        desglose: [],
      },
    });
  });
});
