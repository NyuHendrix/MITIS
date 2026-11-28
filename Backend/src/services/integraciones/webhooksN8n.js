const env = require('../../config/env');

async function dispararWebhook(evento, payload) {
  if (!env.n8nWebhookUrl) {
    console.warn('N8N_WEBHOOK_URL no configurado. Se omite el disparo.');
    return null;
  }

  const response = await fetch(`${env.n8nWebhookUrl}/${evento}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(env.n8nApiKey && { 'X-API-Key': env.n8nApiKey }),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) throw new Error(`Error al disparar webhook n8n: ${evento}`);
  return response.json();
}

module.exports = { dispararWebhook };