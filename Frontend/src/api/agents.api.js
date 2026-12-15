/** @module src/api/agents.api @responsibility Contrato de agentes. @requirements RF-12 */
import httpClient from './httpClient.js';

export const agentsApi = {
  list: () => httpClient.get('/agentes').then((value) => value.data || value),
  run: (code, parameters, action = 'responder') => httpClient.post('/agentes/ejecutar', {
    agente: code,
    accion: action,
    parametros: parameters
  }).then((value) => value.data || value),
  executions: (code, params) => httpClient.get(`/agentes/${code}/ejecuciones`, { params }).then((value) => value.data || value),
  allExecutions: (params) => httpClient.get('/agentes/ejecuciones', { params }).then((value) => value.data || value),
  usage: () => httpClient.get('/agentes/consumo').then((value) => value.data || value),
  updateModel: (provider, settings) => httpClient.patch(`/agentes/modelos/${provider}`, settings).then((value) => value.data || value),
  requestTokens: (request) => httpClient.post('/agentes/solicitudes-tokens', request).then((value) => value.data || value)
};
