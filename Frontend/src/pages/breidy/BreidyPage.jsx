import { useState } from 'react';
import { Copy, Plus, Search, Sparkles } from 'lucide-react';

export default function BreidyPage() {
  const [evidence,setEvidence]=useState(false);
  const [question,setQuestion]=useState('');
  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Orquestador determinista</p><h1>Chat con Breidy</h1></div><button className={evidence?'mitis-button primary':'mitis-button secondary'} onClick={()=>setEvidence(!evidence)}>Modo Evidencia</button></div>
      <section className="breidy-chat-layout">
        <aside className="breidy-chat-aside">
          <img src="/src/img/chatBot.jpeg" alt="Breidy"/>
          <h2>Breidy está sereno</h2><p>Consulta tus ventas con datos verificables.</p>
          <div className="breidy-suggestions">{['Margen por producto','Ventas del fin de semana','Diferencial BCCR'].map((item)=><button type="button" key={item} onClick={()=>setQuestion(item)}>{item}</button>)}</div>
        </aside>
        <div className="breidy-conversation">
          <div className="document-message document-message--user">¿Cuál fue mi margen por producto el mes pasado?</div>
          <div className="document-message document-message--breidy">
            <img src="/src/img/chatBot.jpeg" alt="Breidy"/>
            <div><strong>Breidy</strong><p>El margen consolidado del mes pasado fue:</p><span className="breidy-total">₡4.280.000</span>
              <div className="breidy-bars">{[['Capuccino 12 oz','53,5 %'],['Pan dulce','61,1 %'],['Combo desayuno','51,3 %'],['Emparedado club','48,9 %']].map(([name,pct])=><div key={name}><span>{name}</span><i><b style={{width:pct}}/></i><strong>{pct}</strong></div>)}</div>
              <div className="breidy-opportunity"><Sparkles size={15}/><div><strong>Oportunidad serena</strong><p>Pan dulce tiene el margen más alto. Considera promoverlo junto al café.</p></div></div>
              {evidence&&<div className="breidy-evidence"><strong>Modo Evidencia</strong><code>SELECT producto, SUM(margen) FROM ventas_novembre GROUP BY producto;</code><span>1.000 filas procesadas</span><span>Hash SHA-256 · 8c21…aa74</span></div>}
              <div className="document-actions"><button type="button"><Copy size={13}/>Copiar</button><button type="button"><Plus size={13}/>Agregar</button></div>
            </div>
          </div>
          <label className="mitis-ask"><Sparkles size={15}/><input value={question} onChange={(e)=>setQuestion(e.target.value)} placeholder="Pregúntale a Breidy…"/><button type="button"><Search size={16}/></button></label>
        </div>
      </section>
    </div>
  );
}
