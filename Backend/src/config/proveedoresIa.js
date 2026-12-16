const { LIMITES_IA } = require('./constants');

const PROVEEDORES = {
  deepseek: {
    baseUrl: 'https://api.deepseek.com/v1',
    modeloDefault: 'deepseek-chat',
    modeloVision: null,
    modeloImagen: null,
    variableClave: 'DEEPSEEK_API_KEY',
    alias: ['deepseek', 'deepseek-chat'],
  },
  anthropic: {
    baseUrl: 'https://api.anthropic.com/v1',
    modeloDefault: 'claude-3-5-haiku-latest',
    modeloVision: 'claude-3-5-haiku-latest',
    modeloImagen: null,
    variableClave: 'ANTHROPIC_API_KEY',
    alias: ['anthropic', 'claude'],
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    modeloDefault: 'gpt-4.1-mini',
    modeloVision: 'gpt-4.1-mini',
    modeloImagen: 'gpt-image-1',
    variableClave: 'OPENAI_API_KEY',
    alias: ['openai'],
  },
  kimi: {
    baseUrl: 'https://api.moonshot.ai/v1',
    modeloDefault: 'kimi-k3.1-pro',
    modeloVision: null,
    modeloImagen: null,
    variableClave: 'KIMI_API_KEY',
    alias: ['kimi', 'moonshot', 'moonshotai', 'kimi-moonshotai', 'moonshot-ai'],
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    modeloDefault: 'openai/gpt-oss-120b',
    modeloVision: 'meta-llama/llama-4-scout-17b-16e-instruct',
    modeloImagen: null,
    variableClave: 'GROQ_API_KEY',
    alias: ['groq', 'groq-cloud'],
    limites: LIMITES_IA.GROQ,
  },
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    modeloDefault: 'openrouter/free',
    modeloVision: 'google/gemini-2.5-flash',
    modeloImagen: null,
    variableClave: 'OPENROUTER_API_KEY',
    alias: ['openrouter'],
    limites: LIMITES_IA.OPENROUTER,
  },
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    modeloDefault: 'gemini-2.5-flash',
    modeloVision: 'gemini-2.5-flash',
    modeloImagen: null,
    variableClave: 'GEMINI_API_KEY',
    alias: ['gemini', 'google', 'google-gemini'],
    limites: LIMITES_IA.GEMINI,
  },
  cloudflare: {
    baseUrl: 'https://api.cloudflare.com/client/v4',
    modeloDefault: '@cf/meta/llama-3.1-8b-instruct',
    modeloVision: null,
    modeloImagen: '@cf/black-forest-labs/flux-1-schnell',
    variableClave: 'CLOUDFLARE_API_TOKEN',
    alias: ['cloudflare', 'cf', 'workers-ai', 'cloudflare-ai'],
  },
};

const ORDEN_PREFERENCIA = ['openai', 'kimi', 'groq', 'gemini', 'openrouter', 'anthropic'];

function normalizarProveedor(valor) {
  if (!valor) return null;
  const normalizado = String(valor)
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  if (!normalizado) return null;
  for (const [clave, proveedor] of Object.entries(PROVEEDORES)) {
    if (clave === normalizado || proveedor.alias.includes(normalizado)) return clave;
  }
  return null;
}

module.exports = { PROVEEDORES, ORDEN_PREFERENCIA, normalizarProveedor };
