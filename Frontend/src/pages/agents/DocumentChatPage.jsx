import { useState } from 'react';
import { Copy, FileText, Search, ShieldCheck, Sparkles, Upload } from 'lucide-react';

export default function DocumentChatPage() {
  const [state,setState]=useState('ready');
  const [question,setQuestion]=useState('');
  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>RAG local · Bóveda estricta</p><h1>Chat con documentos</h1></div></div>
      {state==='upload' ? (
        <section className="document-index"><button className="agent-upload" onClick={()=>setState('indexing')}><Upload size={28}/><strong>Contrato-servicio.pdf</strong><span>12 páginas · 3,8 MB</span></button></section>
      ) : state==='indexing' ? (
        <section className="document-ready"><img src="/src/img/Loading.jpeg" alt="Indexando"/><h2>Indexando con serenidad…</h2><div className="document-index-steps"><span><CheckIcon/>OCR</span><span><CheckIcon/>Chunks</span><span className="active"><CheckIcon/>Vectorización local</span></div></section>
      ) : (
        <section className="document-chat-layout">
          <aside className="document-sidebar">
            <button className="mitis-button secondary" onClick={()=>setState('upload')}><Upload size={14}/>Cargar documento</button>
            <div className="document-ready-card"><FileText size={20}/><div><strong>Contrato-servicio.pdf</strong><span>Documento listo para consultar</span></div></div>
            <div className="document-meta"><strong>Clasificación documental</strong><span>Contrato de servicios</span><span>12 páginas</span><span>48 fragmentos</span><span>4,2 s</span><span>99,8 %</span></div>
            <div className="document-isolation"><ShieldCheck size={16}/><span>Aislamiento estricto de bóveda</span></div>
          </aside>
          <div className="document-conversation">
            <div className="document-suggestions">{['¿Cuál es el plazo de vigencia?','¿Qué cláusula habla de pagos?','¿Hay penalizaciones por retraso?'].map((item)=><button type="button" key={item} onClick={()=>setQuestion(item)}>{item}</button>)}</div>
            <div className="document-message document-message--user">¿Qué cláusula habla de pagos?</div>
            <div className="document-message document-message--breidy">
              <img src="/src/img/chatBot.jpeg" alt="Breidy"/>
              <div><strong>Breidy</strong><p>La cláusula 6 establece que el pago se realizará dentro de los <b>15 días naturales</b> posteriores a la recepción conforme.</p><blockquote>“El Cliente efectuará el pago en un plazo máximo de quince días naturales…” <small>Contrato-servicio.pdf · Pág. 4</small></blockquote><div className="document-actions"><button type="button"><Copy size={13}/>Copiar cita</button><button type="button">Ver en Pág. 4</button></div></div>
            </div>
            <label className="mitis-ask"><Sparkles size={15}/><input value={question} onChange={(e)=>setQuestion(e.target.value)} placeholder="Pregunta sobre el documento…" /><button type="button" aria-label="Buscar"><Search size={16}/></button></label>
          </div>
        </section>
      )}
    </div>
  );
}

function CheckIcon(){ return <span className="document-check">✓</span>; }
