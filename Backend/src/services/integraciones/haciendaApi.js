const BASE_URL = 'https://api.hacienda.go.cr';
const REQUEST_TIMEOUT_MS = 10000;
const EXCHANGE_RATE_URL = 'https://open.er-api.com/v6/latest';
const EXCHANGE_RATE_CACHE_TTL_MS = 60 * 60 * 1000;
const EXCHANGE_RATE_STALE_TTL_MS = 24 * 60 * 60 * 1000;
const exchangeRateCache = new Map();

function createUpstreamError(status = 502, message = 'No fue posible consultar la API de Hacienda.') {
  const error = new Error(message);
  error.status = status;
  error.publicMessage = message;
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

function getCachedExchangeRates(baseCode, allowStale = false) {
  const cached = exchangeRateCache.get(baseCode);
  if (!cached) return null;

  const age = Date.now() - cached.fetchedAt;
  const nextUpdate = Date.parse(cached.data.nextUpdateAt || '');
  const providerExpired = Number.isFinite(nextUpdate) && nextUpdate < Date.now();
  if (age <= EXCHANGE_RATE_CACHE_TTL_MS) {
    return { ...cached.data, stale: providerExpired };
  }
  if (allowStale && age <= EXCHANGE_RATE_STALE_TTL_MS) return { ...cached.data, stale: true };
  return null;
}

async function consultarDivisas(base = 'USD', forceRefresh = false) {
  const baseCode = base.toUpperCase();
  if (!forceRefresh) {
    const cached = getCachedExchangeRates(baseCode);
    if (cached) return cached;
  }

  let response;
  try {
    response = await fetch(`${EXCHANGE_RATE_URL}/${encodeURIComponent(baseCode)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    const stale = getCachedExchangeRates(baseCode, true);
    if (stale) return stale;
    throw createUpstreamError(503, 'El servicio de divisas no está disponible. Inténtalo de nuevo en unos minutos.');
  }

  if (!response.ok) {
    const stale = getCachedExchangeRates(baseCode, true);
    if (stale) return stale;
    throw createUpstreamError(503, 'El servicio de divisas no pudo entregar cotizaciones.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    const stale = getCachedExchangeRates(baseCode, true);
    if (stale) return stale;
    throw createUpstreamError(502, 'El servicio de divisas devolvió una respuesta inválida.');
  }

  if (
    !payload
    || typeof payload !== 'object'
    || payload.result !== 'success'
    || payload.base_code !== baseCode
    || !payload.rates
    || typeof payload.rates !== 'object'
  ) {
    const stale = getCachedExchangeRates(baseCode, true);
    if (stale) return stale;
    throw createUpstreamError(400, 'El servicio no admite el código de moneda solicitado.');
  }

  const rates = Object.fromEntries(
    Object.entries(payload.rates).filter(([, rate]) => Number.isFinite(rate) && rate > 0)
  );
  if (!rates[baseCode] || !Object.keys(rates).length) {
    throw createUpstreamError(502, 'El servicio de divisas devolvió cotizaciones inválidas.');
  }

  const data = {
    baseCode,
    rates,
    updatedAt: payload.time_last_update_utc || null,
    nextUpdateAt: payload.time_next_update_utc || null,
    source: 'ExchangeRate-API',
    stale: Number.isFinite(Date.parse(payload.time_next_update_utc || ''))
      && Date.parse(payload.time_next_update_utc) < Date.now(),
  };
  exchangeRateCache.set(baseCode, { data, fetchedAt: Date.now() });
  return data;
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
  consultarDivisas,
};
