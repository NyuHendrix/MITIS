/**
 * @module src/api/metrics.api
 * @responsibility Métricas del panel obtenidas desde la API real (RF-08).
 * @requirements RF-08
 */
import httpClient from './httpClient.js';

export const metricsApi = {
  summary: () => httpClient.get('/metrics/summary').then((result) => result.data || result),
  trend: () => httpClient.get('/metrics/trend').then((result) => result.data || result),
  channelShare: () => httpClient.get('/metrics/channel-share').then((result) => result.data || result)
};