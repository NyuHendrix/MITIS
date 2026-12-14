/** @module src/api/agents.api @responsibility Contrato de agentes. @requirements RF-12 */
import httpClient from './httpClient.js';

export const agentsApi = {
  list: () => httpClient.get('/agents').then((value) => value.data || value),
  run: (code, parameters, action = 'responder') => httpClient.post('/agents/ejecutar', {
    agente: code,
    accion: action,
    parametros: parameters
  }).then((value) => value.data || value),
  executions: (code, params) => httpClient.get(`/agents/${code}/executions`, { params }).then((value) => value.data || value)
};
