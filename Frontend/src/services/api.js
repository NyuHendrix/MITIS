import httpClient from '../api/httpClient.js';
import env from '../config/env.js';
import { mockMetricas, mockBitacoras, mockReportes } from './mocks/mitisData.js';

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

export const api = {
  login: (payload) => env.useMocks ? delay().then(() => ({ token: 'demo-token', user: payload })) : httpClient.post('/auth/login', payload),
  me: () => env.useMocks ? delay().then(() => ({ user: null })) : httpClient.get('/me'),
  metricas: () => env.useMocks ? delay().then(() => mockMetricas) : httpClient.get('/metricas'),
  bitacoras: () => env.useMocks ? delay().then(() => mockBitacoras) : httpClient.get('/bitacoras'),
  reportes: () => env.useMocks ? delay().then(() => mockReportes) : httpClient.get('/reportes'),
  tipoCambio: () => env.useMocks
    ? delay().then(() => ({ compra: 512.40, venta: 519.85, moneda: 'CRC', fuente: 'BCCR' }))
    : httpClient.get('/tipo-cambio')
};
