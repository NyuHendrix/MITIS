/**
 * @module src/hooks/useVoiceRecorder
 * @responsibility Graba audio del micrófono con MediaRecorder (compatible con
 *   Chrome, Edge, Firefox y Safari) y lo envía al backend para transcribirlo con
 *   ElevenLabs Speech-to-Text. Sustituye al Web Speech API, que fallaba según el
 *   navegador o la red.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { voiceAssistantApi } from '../api/voiceAssistant.api.js';

const MAX_RECORDING_MS = 60000;
const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus'
];

function pickMimeType() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder?.isTypeSupported !== 'function') {
    return '';
  }
  return MIME_CANDIDATES.find((type) => window.MediaRecorder.isTypeSupported(type)) || '';
}

function mensajeDeError(error) {
  const name = error?.name || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Permiso de micrófono denegado. Habilítalo en el navegador e inténtalo de nuevo.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No encontramos un micrófono conectado.';
  }
  if (name === 'NotReadableError') {
    return 'El micrófono está en uso por otra aplicación.';
  }
  return 'No pudimos acceder al micrófono. Revisa la configuración del navegador.';
}

export function useVoiceRecorder({ onTranscribed } = {}) {
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const cancelledRef = useRef(false);
  const onTranscribedRef = useRef(onTranscribed);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    onTranscribedRef.current = onTranscribed;
  }, [onTranscribed]);

  const releaseStream = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks?.().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
  }, []);

  useEffect(() => () => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch { /* ignorar si el navegador ya lo detuvo */ }
    }
    releaseStream();
  }, [releaseStream]);

  const enviarATranscribir = useCallback(async (blob) => {
    setTranscribing(true);
    try {
      const data = await voiceAssistantApi.transcribe(blob);
      const texto = typeof data?.texto === 'string' ? data.texto.trim() : '';
      if (!texto) {
        setError('No pudimos entender el audio. Intenta hablar más claro.');
        return;
      }
      setError('');
      onTranscribedRef.current?.(texto);
    } catch (requestError) {
      setError(requestError?.message || 'No pudimos transcribir el audio. Inténtalo de nuevo.');
    } finally {
      setTranscribing(false);
    }
  }, []);

  const start = useCallback(async () => {
    setError('');
    cancelledRef.current = false;
    if (typeof window === 'undefined' || !window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) {
      setError('Tu navegador no permite grabar audio. Abre la app en HTTPS o usa un navegador actualizado.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickMimeType();
      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        cancelledRef.current = true;
        releaseStream();
        setRecording(false);
        setError('La grabación se interrumpió. Inténtalo de nuevo.');
      };
      recorder.onstop = () => {
        const chunks = chunksRef.current;
        chunksRef.current = [];
        const type = recorder.mimeType || mimeType || 'audio/webm';
        releaseStream();
        setRecording(false);
        if (cancelledRef.current) {
          cancelledRef.current = false;
          return;
        }
        const blob = new Blob(chunks, { type });
        if (blob.size === 0) {
          setError('No se grabó audio. Inténtalo de nuevo.');
          return;
        }
        enviarATranscribir(blob);
      };
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      timerRef.current = setTimeout(() => {
        const activeRecorder = recorderRef.current;
        if (activeRecorder && activeRecorder.state !== 'inactive') activeRecorder.stop();
      }, MAX_RECORDING_MS);
    } catch (accessError) {
      releaseStream();
      setRecording(false);
      setError(mensajeDeError(accessError));
    }
  }, [enviarATranscribir, releaseStream]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
      return;
    }
    releaseStream();
    setRecording(false);
  }, [releaseStream]);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
      return;
    }
    releaseStream();
    setRecording(false);
  }, [releaseStream]);

  const toggle = useCallback(() => {
    if (recording) stop();
    else start();
  }, [recording, start, stop]);

  return { recording, transcribing, error, setError, start, stop, cancel, toggle };
}

export default useVoiceRecorder;