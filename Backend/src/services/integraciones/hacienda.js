const env = require('../../config/env');

async function obtenerTokenHacienda() {
  const idpUrl = 'https://idp.comprobanteselectronicos.go.cr/auth/realms/rut-stag/protocol/openid-connect/token';
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: env.haciendaClientId,
    client_secret: env.haciendaClientSecret,
    username: env.haciendaUsuario,
    password: env.haciendaClave,
  });

  const response = await fetch(idpUrl, { method: 'POST', body });
  if (!response.ok) throw new Error('No fue posible autenticarse con Hacienda');
  const data = await response.json();
  return data.access_token;
}

async function enviarComprobante(comprobante) {
  const token = await obtenerTokenHacienda();
  const url = env.haciendaEnv === 'sandbox'
    ? 'https://api.comprobanteselectronicos.go.cr/recepcion-sandbox/v1/comprobantes'
    : 'https://api.comprobanteselectronicos.go.cr/recepcion/v1/comprobantes';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(comprobante),
  });

  if (!response.ok) throw new Error('Error al enviar comprobante a Hacienda');
  return response.json();
}

module.exports = { obtenerTokenHacienda, enviarComprobante };