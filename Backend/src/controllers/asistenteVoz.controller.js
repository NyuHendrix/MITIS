const env = require('../config/env');
const { chatCompletion } = require('../services/ia/provider');
const { tieneConsentimientoIa } = require('../services/ia/consentimiento');

const ELEVENLABS_BASE_URL = 'https://api.elevenlabs.io/v1';
const DEFAULT_VOICE_ID = 'TFkXIkFuVEdFdpuccHfN';
const DEFAULT_TTS_MODEL = 'eleven_multilingual_v2';
const DEFAULT_STT_MODEL = 'scribe_v1';
const STT_LANGUAGE_CODE = 'spa';
const STT_TIMEOUT_MS = 30000;
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const MENSAJE_SIN_CONSENTIMIENTO = 'Debes aceptar el consentimiento de IA antes de usar el asistente de voz.';

function configuracionElevenLabs() {
  const config = env.elevenlabs || {};
  return {
    apiKey: config.apiKey || process.env.ELEVENLABS_API_KEY || '',
    voiceId: config.voiceId || DEFAULT_VOICE_ID,
    modelId: config.modelId || DEFAULT_TTS_MODEL,
    speechToTextModel: config.speechToTextModel || DEFAULT_STT_MODEL,
  };
}

function errorConEstado(mensaje, status, code) {
  return Object.assign(new Error(mensaje), { status, code });
}

function nombreArchivoAudio(mimeType) {
  if (mimeType.includes('mp4')) return 'audio.mp4';
  if (mimeType.includes('ogg')) return 'audio.ogg';
  if (mimeType.includes('wav')) return 'audio.wav';
  if (mimeType.includes('mpeg')) return 'audio.mp3';
  return 'audio.webm';
}

async function sintetizarElevenLabs(texto) {
  const { apiKey, voiceId, modelId } = configuracionElevenLabs();
  if (!apiKey || !texto) return null;

  const response = await fetch(`${ELEVENLABS_BASE_URL}/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: texto,
      model_id: modelId,
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
      },
    }),
  });

  if (!response.ok) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.toString('base64');
}

/**
 * Transcribe un audio grabado en el navegador con ElevenLabs Speech-to-Text (Scribe).
 * El audio solo se reenvía para obtener el texto; no se persiste.
 */
async function transcribirElevenLabs(audio, mimeType) {
  const { apiKey, speechToTextModel } = configuracionElevenLabs();
  if (!apiKey) {
    throw errorConEstado('La transcripción de voz no está configurada.', 503, 'STT_NOT_CONFIGURED');
  }

  const form = new FormData();
  form.append('model_id', speechToTextModel);
  form.append('language_code', STT_LANGUAGE_CODE);
  form.append('file', new Blob([audio], { type: mimeType }), nombreArchivoAudio(mimeType));

  const timeoutSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(STT_TIMEOUT_MS)
    : undefined;

  const response = await fetch(`${ELEVENLABS_BASE_URL}/speech-to-text`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey },
    body: form,
    signal: timeoutSignal,
  });

  if (!response.ok) {
    throw errorConEstado('No pudimos transcribir el audio en este momento.', 502, 'STT_FAILED');
  }

  const data = await response.json();
  return typeof data?.text === 'string' ? data.text.trim() : '';
}

async function conversar(req, res, next) {
  try {
    const { mensaje, historial = [] } = req.body;
    const usuario = req.usuario;
    const tieneConsentimiento = await tieneConsentimientoIa(usuario.organizacion_id, usuario.id);
    if (!tieneConsentimiento) {
      return res.status(403).json({ message: MENSAJE_SIN_CONSENTIMIENTO });
    }

    const mensajes = [
      {
        role: 'system',
        content: 'Eres Breidy, el asistente de voz de MITIS. Responde siempre en español de Costa Rica, de forma breve, útil y natural para ser leída en voz alta. No inventes datos de la empresa ni afirmes haber ejecutado acciones. Para consultas que requieran datos internos, indica que la persona debe abrir el agente correspondiente.',
      },
      ...historial.slice(-8).map(({ role, content }) => ({ role, content })),
      { role: 'user', content: mensaje },
    ];
    const respuesta = await chatCompletion(mensajes, { maxTokens: 250, temperature: 0.4 });
    let audioBase64 = null;
    try {
      audioBase64 = await sintetizarElevenLabs(respuesta);
    } catch {
      audioBase64 = null;
    }
    return res.json(audioBase64 ? { respuesta, audioBase64, audioMimeType: 'audio/mpeg' } : { respuesta });
  } catch (error) {
    return next(error);
  }
}

/**
 * Recibe el audio crudo grabado por el navegador (MediaRecorder) y devuelve su transcripción.
 * El acceso al audio queda detrás del mismo consentimiento de IA que la conversación por voz.
 */
async function transcribir(req, res, next) {
  try {
    const usuario = req.usuario;
    const tieneConsentimiento = await tieneConsentimientoIa(usuario.organizacion_id, usuario.id);
    if (!tieneConsentimiento) {
      return res.status(403).json({ message: MENSAJE_SIN_CONSENTIMIENTO });
    }

    const audio = req.body;
    if (!Buffer.isBuffer(audio) || audio.length === 0) {
      return res.status(400).json({ message: 'Envía un audio válido para transcribir.' });
    }
    if (audio.length > MAX_AUDIO_BYTES) {
      return res.status(413).json({ message: 'El audio es demasiado largo. Graba un mensaje más corto.' });
    }

    const mimeType = String(req.headers['content-type'] || 'audio/webm').split(';')[0].trim() || 'audio/webm';
    const texto = await transcribirElevenLabs(audio, mimeType);
    if (!texto) {
      return res.status(422).json({ message: 'No pudimos entender el audio. Intenta hablar más claro.' });
    }
    return res.json({ texto });
  } catch (error) {
    if (Number.isInteger(error.status)) {
      return res.status(error.status).json({ code: error.code, message: error.message });
    }
    return next(error);
  }
}

module.exports = { conversar, transcribir, sintetizarElevenLabs, transcribirElevenLabs };
