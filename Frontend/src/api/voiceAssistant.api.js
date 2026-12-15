import httpClient from './httpClient.js';

export const voiceAssistantApi = {
  ask: (mensaje, historial) => httpClient.post('/asistente-voz', { mensaje, historial }),
};
