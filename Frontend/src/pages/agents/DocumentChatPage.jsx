import { useState } from 'react';
import { ArrowUp, LoaderCircle, Sparkles } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';

const QUESTIONS = ['¿Qué documentos están indexados?', '¿Puedes citar una cláusula de un documento?'];

export default function DocumentChatPage() {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);

  const ask = async (value = question) => {
    const clean = value.trim();
    if (!clean || busy) return;
    setMessages((current) => [...current, { from: 'user', text: clean }]);
    setQuestion('');
    setBusy(true);
    try {
      const result = await agentsApi.run('chat_documentos', { pregunta: clean }, 'consultar');
      setMessages((current) => [...current, {
        from: 'assistant',
        text: result.ia?.respuesta || result.respuesta,
        aiStatus: result.ia?.estado,
      }]);
    } catch (error) {
      setMessages((current) => [...current, { from: 'assistant', text: error.message }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Consulta con fuentes internas</p><h1>Chat con documentos</h1></div></div>
      <section className="document-chat-layout">
        <aside className="document-sidebar">
          <div className="document-isolation"><span>El repositorio documental y la indexación aún no están configurados.</span></div>
          <p>Sin documentos indexados, el agente no inventará citas ni contenido de archivos.</p>
        </aside>
        <div className="document-conversation" aria-live="polite">
          <div className="document-suggestions">{QUESTIONS.map((item) => <button type="button" key={item} onClick={() => ask(item)} disabled={busy}>{item}</button>)}</div>
          {messages.map((message, index) => message.from === 'user'
            ? <div className="document-message document-message--user" key={`${message.text}-${index}`}>{message.text}</div>
            : <div className="document-message document-message--breidy" key={`${message.text}-${index}`}><div><strong>MITIS</strong><p>{message.text}</p>{message.aiStatus === 'no_configurada' && <small>Kimi no está configurado.</small>}{message.aiStatus === 'consentimiento_requerido' && <small>Autoriza Análisis con Breidy IA en el Centro de privacidad para usar Kimi.</small>}</div></div>)}
          {busy && <div className="document-message document-message--breidy"><LoaderCircle className="agent-loading" size={18}/><p>Consultando…</p></div>}
          <form className="mitis-ask" onSubmit={(event) => { event.preventDefault(); ask(); }}>
            <Sparkles size={15}/><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Pregunta sobre tus documentos…" aria-label="Pregunta documental"/>
            <button type="submit" disabled={busy || !question.trim()} aria-label="Enviar pregunta">{busy ? <LoaderCircle className="agent-loading" size={17}/> : <ArrowUp size={17}/>}</button>
          </form>
        </div>
      </section>
    </div>
  );
}
