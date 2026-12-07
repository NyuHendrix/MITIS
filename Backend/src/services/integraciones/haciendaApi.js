const BASE_URL = 'https://api.hacienda.go.cr';
const REQUEST_TIMEOUT_MS = 10000;

function createUpstreamError(status = 502) {
  const error = new Error('No fue posible consultar la API de Hacienda.');
  error.status = status;
  return error;
}

async function consultarHacienda(path, parametros = {}) {
  const url = new URL(path, BASE_URL);
  Object.entries(parametros).forEach(([key, value]) => {
    if (value !== undefined) url.searchParams.set(key, value);
  });

  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw createUpstreamError();
  }

  if (!response.ok) {
    throw createUpstreamError(response.status === 404 ? 404 : 502);
  }

  try {
    return await response.json();
  } catch {
    throw createUpstreamError();
  }
}

module.exports = {
  consultarContribuyente: (identificacion) => consultarHacienda('/fe/ae', { identificacion }),
  consultarDolar: () => consultarHacienda('/indicadores/tc/dolar'),
  consultarHistoricoDolar: (desde, hasta) => consultarHacienda(
    '/indicadores/tc/dolar/historico',
    { d: desde, h: hasta }
  ),
  consultarEuro: () => consultarHacienda('/indicadores/tc/euro'),
  consultarExoneracion: (autorizacion) => consultarHacienda('/fe/ex', { autorizacion }),
  consultarCabys: (parametros) => consultarHacienda('/fe/cabys', parametros),
};
