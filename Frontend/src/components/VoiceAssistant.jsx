import { useEffect, useRef, useState } from 'react';
import { Bot, LoaderCircle, Mic, MicOff, Send, X } from 'lucide-react';
import { voiceAssistantApi } from '../api/voiceAssistant.api.js';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder.js';
import SignalOrb from './SignalOrb.jsx';

const welcome = 'Hola, soy Breidy. ¿En qué puedo ayudarte?';

export default function VoiceAssistant() {
  const audioRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([{ role: 'assistant', content: welcome }]);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => {
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
  }, []);

  const speak = (text, audioBase64, audioMimeType = 'audio/mpeg') => {
    audioRef.current?.pause();
    if (audioBase64) {
      const audio = new Audio(`data:${audioMimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      audio.onplay = () => setSpeaking(true);
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => {
        setSpeaking(false);
        speak(text);
      };
      audio.play().catch(() => speak(text));
      return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-CR';
    utterance.rate = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const send = async (value = draft) => {
    const mensaje = value.trim();
    if (!mensaje || busy) return;
    const previous = messages.filter((item, index) => index > 0).slice(-8);
    setMessages((items) => [...items, { role: 'user', content: mensaje }]);
    setDraft('');
    setBusy(true);
    setError('');
    try {
      const data = await voiceAssistantApi.ask(mensaje, previous);
      setMessages((items) => [...items, { role: 'assistant', content: data.respuesta }]);
      speak(data.respuesta, data.audioBase64, data.audioMimeType);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const {
    recording,
    transcribing,
    error: recorderError,
    setError: setRecorderError,
    cancel: cancelRecording,
    toggle: toggleRecording,
  } = useVoiceRecorder({
    onTranscribed: (texto) => {
      setDraft(texto);
      send(texto);
    },
  });

  const closeAssistant = () => {
    cancelRecording();
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    setRecorderError('');
    setSpeaking(false);
    setOpen(false);
  };

  const visibleError = error || recorderError;
  const estado = recording
    ? 'Grabando…'
    : transcribing
      ? 'Transcribiendo…'
      : busy
        ? 'Pensando…'
        : 'Asistente disponible';

  return (
    <section className={`voice-assistant${open ? ' is-open' : ''}`} aria-label="Asistente de voz">
      {open && <div className="voice-assistant__panel" id="voice-assistant-panel">
        <header><div><Bot size={18} /><span><strong>Breidy por voz</strong><small>{estado}</small></span></div><button type="button" onClick={closeAssistant} aria-label="Cerrar asistente"><X size={17} /></button></header>
        <div className="voice-assistant__messages" aria-live="polite">
          {messages.map((message, index) => <p className={`voice-assistant__message ${message.role}`} key={`${message.role}-${index}`}>{message.content}</p>)}
          {busy && <p className="voice-assistant__message assistant"><LoaderCircle className="agent-loading" size={15} /> Preparando respuesta…</p>}
        </div>
        {visibleError && <p className="voice-assistant__error" role="alert">{visibleError}</p>}
        <form onSubmit={(event) => { event.preventDefault(); send(); }}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Escribe o usa el micrófono…" aria-label="Mensaje para Breidy" />
          <button
            type="button"
            className={recording ? 'is-listening' : ''}
            onClick={toggleRecording}
            disabled={transcribing}
            aria-label={recording ? 'Detener grabación' : transcribing ? 'Transcribiendo audio' : 'Hablar'}
            aria-pressed={recording}
          >
            {recording ? <MicOff size={17} /> : transcribing ? <LoaderCircle className="agent-loading" size={17} /> : <Mic size={17} />}
          </button>
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Enviar"><Send size={16} /></button>
        </form>
      </div>}
      <button
        type="button"
        className="voice-assistant__trigger"
        onClick={() => { if (open) closeAssistant(); else { setOpen(true); speak(welcome); } }}
        aria-label={open ? 'Cerrar asistente de voz' : 'Abrir asistente de voz'}
        aria-expanded={open}
        aria-controls="voice-assistant-panel"
      >
        <SignalOrb
          state={recording ? 'listening' : speaking ? 'speaking' : (busy || transcribing) ? 'thinking' : 'idle'}
          size={58}
          color="#2852f5"
          highlight="#7ec9ff"
          speed={1.15}
          intensity={1.08}
          sensitivity={1.15}
          followPointer
          ariaLabel={open ? 'Cerrar asistente de voz' : 'Abrir asistente de voz'}
        />
      </button>
    </section>
  );
}
