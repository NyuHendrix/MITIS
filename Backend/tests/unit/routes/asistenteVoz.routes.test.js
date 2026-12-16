jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));
jest.mock('../../../src/services/ia/provider', () => ({
  chatCompletion: jest.fn(),
}));
jest.mock('../../../src/services/ia/consentimiento', () => ({
  tieneConsentimientoIa: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const { chatCompletion } = require('../../../src/services/ia/provider');
const { tieneConsentimientoIa } = require('../../../src/services/ia/consentimiento');
const routes = require('../../../src/routes');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const VOZ_BREIDY = 'TFkXIkFuVEdFdpuccHfN';
const originalFetch = global.fetch;
const originalElevenLabs = { ...env.elevenlabs };
const originalApiKeyEnv = process.env.ELEVENLABS_API_KEY;

const app = express();
app.use(express.json());
app.use('/api/v1', routes);

function token() {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: 'admin' },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

function mockSuscripcionActiva() {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('SELECT estado_suscripcion')) {
      return { rows: [{ estado_suscripcion: 'active', prueba_hasta: null }] };
    }
    return { rows: [] };
  });
}

describe('Asistente de voz', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.query.mockReset();
    mockSuscripcionActiva();
    tieneConsentimientoIa.mockResolvedValue(true);
    env.elevenlabs = { ...originalElevenLabs, apiKey: 'test-elevenlabs-key' };
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
    env.elevenlabs = { ...originalElevenLabs };
    if (originalApiKeyEnv === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = originalApiKeyEnv;
  });

  test('bloquea el asistente cuando falta el consentimiento de IA', async () => {
    tieneConsentimientoIa.mockResolvedValue(false);

    const response = await request(app)
      .post('/api/v1/asistente-voz')
      .set('Authorization', `Bearer ${token()}`)
      .send({ mensaje: 'Hola Breidy' });

    expect(response.status).toBe(403);
    expect(response.body.message).toContain('consentimiento de IA');
    expect(chatCompletion).not.toHaveBeenCalled();
  });

  test('responde con texto y audio sintetizado con la voz de ElevenLabs', async () => {
    chatCompletion.mockResolvedValue('Hola, ¿en qué te ayudo?');
    global.fetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => Uint8Array.from(Buffer.from('audio-mp3')).buffer,
    });

    const response = await request(app)
      .post('/api/v1/asistente-voz')
      .set('Authorization', `Bearer ${token()}`)
      .send({ mensaje: 'Hola Breidy' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      respuesta: 'Hola, ¿en qué te ayudo?',
      audioBase64: Buffer.from('audio-mp3').toString('base64'),
      audioMimeType: 'audio/mpeg',
    });
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ_BREIDY}`);
    expect(options.headers['xi-api-key']).toBe('test-elevenlabs-key');
    expect(JSON.parse(options.body).model_id).toBe('eleven_multilingual_v2');
  });

  test('transcribe el audio grabado con ElevenLabs Speech-to-Text', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ text: '¿Cuáles fueron mis ventas de hoy?' }),
    });

    const response = await request(app)
      .post('/api/v1/asistente-voz/transcribir')
      .set('Authorization', `Bearer ${token()}`)
      .set('Content-Type', 'audio/webm;codecs=opus')
      .send(Buffer.from('audio-grabado'));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ texto: '¿Cuáles fueron mis ventas de hoy?' });

    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.elevenlabs.io/v1/speech-to-text');
    expect(options.method).toBe('POST');
    expect(options.headers['xi-api-key']).toBe('test-elevenlabs-key');
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get('model_id')).toBe('scribe_v1');
    expect(options.body.get('language_code')).toBe('spa');
    expect(options.body.get('file')).toBeTruthy();
  });

  test('rechaza la transcripción cuando no llega audio binario', async () => {
    const response = await request(app)
      .post('/api/v1/asistente-voz/transcribir')
      .set('Authorization', `Bearer ${token()}`)
      .send({ audio: 'no-es-binario' });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('audio válido');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('responde 503 al transcribir si falta la clave de ElevenLabs', async () => {
    env.elevenlabs = { ...env.elevenlabs, apiKey: '' };
    process.env.ELEVENLABS_API_KEY = '';

    const response = await request(app)
      .post('/api/v1/asistente-voz/transcribir')
      .set('Authorization', `Bearer ${token()}`)
      .set('Content-Type', 'audio/webm')
      .send(Buffer.from('audio-grabado'));

    expect(response.status).toBe(503);
    expect(response.body.code).toBe('STT_NOT_CONFIGURED');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('informa 422 cuando ElevenLabs no devuelve texto', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ text: '   ' }),
    });

    const response = await request(app)
      .post('/api/v1/asistente-voz/transcribir')
      .set('Authorization', `Bearer ${token()}`)
      .set('Content-Type', 'audio/webm')
      .send(Buffer.from('audio-sin-voz'));

    expect(response.status).toBe(422);
    expect(response.body.message).toContain('No pudimos entender el audio');
  });
});