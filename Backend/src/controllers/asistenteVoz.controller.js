const env = require('../config/env');
const { chatCompletion } = require('../services/ia/provider');
const { tieneConsentimientoIa } = require('../services/ia/consentimiento');

async function sintetizarElevenLabs(texto) {
  const apiKey = env.elevenlabs?.apiKey || process.env.ELEVENLABS_API_KEY;
  if (!apiKey || !texto) return null;

  const voiceId = env.elevenlabs?.voiceId || 'EXAVITQu4vr4xnSDxMaL';
  const modelId = env.elevenlabs?.modelId || 'eleven_multilingual_v2';
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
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

async function conversar(req, res, next) {
  try {
    const { mensaje, historial = [] } = req.body;
    const usuario = req.usuario;
    const tieneConsentimiento = await tieneConsentimientoIa(usuario.organizacion_id, usuario.id);
    if (!tieneConsentimiento) {
      return res.status(403).json({ message: 'Debes aceptar el consentimiento de IA antes de usar el asistente de voz.' });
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

module.exports = { conversar };
