/**
 * @module src/api/integrations.api
 * @responsibility Consultas de integraciones públicas de Hacienda.
 */
import httpClient from './httpClient.js';

export const integrationsApi = {
  taxpayer: (identificacion) => httpClient.get('/hacienda/contribuyentes', {
    params: { identificacion },
  }),
  dollarRate: () => httpClient.get('/hacienda/tipo-cambio/dolar'),
  dollarHistory: (desde, hasta) => httpClient.get('/hacienda/tipo-cambio/dolar/historico', {
    params: { d: desde, h: hasta },
  }),
  euroRate: () => httpClient.get('/hacienda/tipo-cambio/euro'),
  currencyRates: (base = 'USD', refresh = false) => httpClient.get('/hacienda/divisas', {
    params: { base, refresh },
  }),
  exemption: (autorizacion) => httpClient.get('/hacienda/exoneraciones', {
    params: { autorizacion },
  }),
  cabys: ({ q, codigo, top } = {}) => httpClient.get('/hacienda/cabys', {
    params: { q, codigo, top },
  }),
};
