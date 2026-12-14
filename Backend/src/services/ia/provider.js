const env = require('../../config/env');
const { LIMITES_IA } = require('../../config/constants');

const PROVEEDORES = {
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    modeloDefault: 'openai/gpt-oss-120b',
    limites: LIMITES_IA.GROQ,
  },
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    modeloDefault: 'openrouter/free',
    limites: LIMITES_IA.OPENROUTER,
  },
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    modeloDefault: 'gemini-2.5-flash',
    limites: LIMITES_IA.GEMINI,
  },
  kimi: {
    baseUrl: 'https://api.moonshot.ai/v1',
    modeloDefault: 'kimi-k3.1-pro',
  },
};

async function chatCompletion(messages, opciones = {}) {
  const proveedor = PROVEEDORES[env.aiProvider];
  if (!proveedor) throw new Error('Proveedor de IA no soportado');
  if (!env.aiApiKey) throw new Error(`Falta la clave de API para el proveedor ${env.aiProvider}.`);

  const body = {
    model: opciones.modelo || env.aiModel || proveedor.modeloDefault,
    messages,
    temperature: opciones.temperature ?? 0.2,
    max_tokens: opciones.maxTokens ?? 512,
  };

  const response = await fetch(`${proveedor.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.aiApiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const error = new Error(`Error en proveedor de IA (${response.status}).`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('El proveedor de IA devolvió una respuesta vacía o inválida.');
  }
  return content.trim();
}

module.exports = { chatCompletion };