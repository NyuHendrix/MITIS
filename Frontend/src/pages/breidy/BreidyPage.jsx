import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, History, LoaderCircle, Sparkles } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import AgentRunResult from '../agents/AgentRunResult.jsx';

const reportPeriod = currentMonthRange();

export default function BreidyPage() {
  const [evidence,setEvidence]=useState(false);
  const [question,setQuestion]=useState('');
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);

  const ask = async (value = question) => {
    const pregunta = value.trim();
    if (!pregunta || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await agentsApi.run('breidy', { pregunta }, 'interpretar'));
      setQuestion('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Orquestador con datos verificables</p><h1>Chat con Breidy</h1></div><div className="agent-filter-row"><Link className="mitis-button secondary" to="/breidy/historial"><History size={15}/>Historial</Link><button type="button" className={evidence?'mitis-button primary':'mitis-button secondary'} onClick={()=>setEvidence(!evidence)}>Modo Evidencia</button></div></div>
      <section className="breidy-chat-layout">
        <aside className="breidy-chat-aside">
          <img src="/src/img/chatBot.jpeg" alt="Breidy"/>
          <h2>Breidy está sereno</h2><p>Consulta tus ventas con datos verificables.</p>
          <div className="breidy-suggestions">{['Margen por producto',`Resume las ventas del ${reportPeriod.desde} al ${reportPeriod.hasta}`,'¿Qué tareas hace el asistente contable?'].map((item)=><button type="button" key={item} onClick={()=>ask(item)} disabled={busy}>{item}</button>)}</div>
        </aside>
        <div className="breidy-conversation" aria-live="polite">
          {!result && !error && <p>Escribe una consulta para obtener datos de tu organización.</p>}
          <AgentRunResult result={result} error={error} title="Respuesta de Breidy" />
          {result && evidence && <AgentRunResult result={{ ...result, ia: undefined }} title="Modo evidencia" />}
          <form className="mitis-ask" onSubmit={(event)=>{event.preventDefault();ask();}}>
            <Sparkles size={15}/><input value={question} onChange={(event)=>setQuestion(event.target.value)} placeholder="Pregúntale a Breidy…" aria-label="Pregunta para Breidy"/>
            <button type="submit" disabled={busy || !question.trim()} aria-label="Enviar pregunta">{busy?<LoaderCircle className="agent-loading" size={17}/>:<ArrowUp size={17}/>}</button>
          </form>
        </div>
      </section>
    </div>
  );
}
