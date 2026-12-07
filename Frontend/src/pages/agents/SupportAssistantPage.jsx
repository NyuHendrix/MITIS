import { useState } from 'react';
import { ArrowUp, LoaderCircle, Sparkles } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import env from '../../config/env.js';

const SUGGESTIONS = ['No puedo acceder a mi cuenta', '¿Cómo cargo un CSV?', '¿Cómo protege MITIS mis datos?'];

function demoReply(question) {
  const text = question.toLocaleLowerCase('es');
  if (/(contraseña|clave|acceso|ingresar)/.test(text)) return 'Puedes recuperar el acceso desde “¿Olvidaste tu contraseña?” en la pantalla de inicio. Por seguridad, nunca compartas tu clave por este canal.';
  if (/(csv|venta|producto)/.test(text)) return 'Registra primero los productos en el catálogo y luego usa Cargar CSV. Antes de guardar, MITIS te mostrará cómo relacionó cada columna.';
  if (/(privacidad|datos|consentimiento)/.test(text)) return 'Puedes revisar los consentimientos desde Privacidad. MITIS resguarda la información de tu organización conforme a la Ley 8968.';
  return 'Quiero revisarlo con calma. Para esta consulta, nuestro equipo de soporte puede darte acompañamiento personalizado.';
}

export default function SupportAssistantPage() {
  const [messages, setMessages] = useState([{ from: 'assistant', text: '¿En qué operación puedo acompañarte con calma?' }]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);

  const ask = async (value = question) => {
    const clean = value.trim();
    if (!clean || busy) return;
    setMessages((current) => [...current, { from: 'user', text: clean }]);
    setQuestion('');
    setBusy(true);
    try {
      const result = env.useMocks ? { respuesta: demoReply(clean) } : await agentsApi.run('asistente_soporte', { pregunta: clean });
      setMessages((current) => [...current, { from: 'assistant', text: result.respuesta }]);
    } catch (error) {
      setMessages((current) => [...current, { from: 'assistant', text: error.message || 'No pude completar la consulta. Inténtalo de nuevo en unos minutos.' }]);
    } finally {
      setBusy(false);
    }
  };

  return <div className="agent-page"><div className="mitis-page-head"><div><p>Asistencia serena</p><h1>Asistente de soporte</h1></div></div><section className="breidy-chat-layout"><aside className="breidy-chat-aside"><img src="/src/img/chatBot.jpeg" alt="Breidy"/><h2>Breidy soporte</h2><p>Configuración y dudas operativas.</p><div className="breidy-suggestions">{SUGGESTIONS.map((suggestion) => <button type="button" key={suggestion} onClick={() => ask(suggestion)} disabled={busy}>{suggestion}</button>)}</div></aside><div className="breidy-conversation" aria-live="polite">{messages.map((message, index) => message.from === 'user' ? <div className="document-message document-message--user" key={`${message.text}-${index}`}>{message.text}</div> : <div className="document-message document-message--breidy" key={`${message.text}-${index}`}><img src="/src/img/chatBot.jpeg" alt=""/><div><strong>Breidy</strong><p>{message.text}</p></div></div>)}{busy && <div className="document-message document-message--breidy"><LoaderCircle className="agent-loading" size={18}/><p>Buscando una guía…</p></div>}<form className="mitis-ask" onSubmit={(event) => { event.preventDefault(); ask(); }}><Sparkles size={15}/><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Describe tu consulta…" aria-label="Consulta para soporte"/><button type="submit" disabled={busy || !question.trim()} aria-label="Enviar consulta"><ArrowUp size={17}/></button></form></div></section></div>;
}
