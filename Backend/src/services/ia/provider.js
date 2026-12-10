const env = require('../../config/env');
const { LIMITES_IA } = require('../../config/constants');
const MAX_TOKENS = 256;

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
};

async function chatCompletion(messages, opciones = {}) {
  const proveedor = PROVEEDORES[env.aiProvider];
  if (!proveedor) throw new Error('Proveedor de IA no soportado');

  const body = {
    model: opciones.modelo || env.aiModel || proveedor.modeloDefault,
    messages,
    temperature: opciones.temperature ?? 0.2,
    max_tokens: Math.min(opciones.maxTokens ?? MAX_TOKENS, MAX_TOKENS),
  };

  const response = await fetch(`${proveedor.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.aiApiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Error en proveedor de IA (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

module.exports = { chatCompletion };