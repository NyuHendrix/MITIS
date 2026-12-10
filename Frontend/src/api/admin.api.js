/** @module src/api/admin.api @responsibility Administración y automatizaciones. @requirements RF-12, RF-16, RF-21 */
import httpClient from './httpClient.js';

export const adminApi = {
  summary: () => httpClient.get('/admin/summary').then((value) => value.data || value),
  agents: {
    list: () => httpClient.get('/admin/agents').then((value) => value.data || value),
    update: (payload) => httpClient.patch('/admin/agents', payload).then((value) => value.data || value)
  },
  dataRequests: {
    list: (params) => httpClient.get('/admin/data-requests', { params }).then((value) => value.data || value)
  },
  n8nStatus: () => httpClient.get('/admin/n8n/status').then((value) => value.data || value)
};
