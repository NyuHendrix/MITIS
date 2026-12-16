import httpClient from './httpClient.js';

export const voiceAssistantApi = {
  ask: (mensaje, historial) => httpClient.post('/asistente-voz', { mensaje, historial }),
  // Envía el audio grabado (MediaRecorder) como cuerpo binario para transcribirlo.
  transcribe: (audioBlob) => httpClient.post('/asistente-voz/transcribir', audioBlob, {
    headers: { 'Content-Type': audioBlob.type || 'audio/webm' },
    timeout: 60000,
  }),
};
