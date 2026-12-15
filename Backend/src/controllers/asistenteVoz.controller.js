const { chatCompletion } = require('../services/ia/provider');
const { tieneConsentimientoIa } = require('../services/ia/consentimiento');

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
    return res.json({ respuesta });
  } catch (error) {
    return next(error);
  }
}

module.exports = { conversar };
