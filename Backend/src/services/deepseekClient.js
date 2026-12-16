const env = require('../config/env');

/**
 * Valida que la configuración de DeepSeek esté presente sin exponer la clave.
 */
function requireDeepSeekConfig() {
  const cfg = env.deepseek || {};
  if (!cfg.apiKey || !String(cfg.apiKey).trim()) {
    throw new Error('Falta la variable de entorno obligatoria: DEEPSEEK_API_KEY');
  }
  return cfg;
}

/**
 * Cliente compartido de DeepSeek para todos los agentes.
 * Incluye reintentos con backoff y timeout configurable.
 */
async function chatCompletion({
  messages,
  model,
  temperature,
  maxTokens,
  responseFormat,
  retries = 2,
} = {}) {
  const cfg = requireDeepSeekConfig();
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error('Se requiere al menos un mensaje para DeepSeek.');
  }

  const endpoint = `${cfg.baseUrl.replace(/\/+$/, '')}/v1/chat/completions`;
  const payload = {
    model: model || cfg.model,
    messages,
    temperature: temperature ?? cfg.temperature,
    max_tokens: maxTokens ?? cfg.maxTokens,
  };
  if (responseFormat) {
    payload.response_format = responseFormat;
  }

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const status = response.status;
        if (status >= 500 || status === 429) {
          throw new Error(`DeepSeek API respondió con estado ${status}`);
        }
        throw new Error(`Error de DeepSeek API (HTTP ${status})`);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('DeepSeek API devolvió una respuesta vacía.');
      }

      return {
        content,
        model: data.model || payload.model,
        usage: data.usage || null,
      };
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

module.exports = {
  requireDeepSeekConfig,
  chatCompletion,
};
