import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, FileSearch, FileText, MessageSquareText, ShieldCheck, Sparkles, Table2, TrendingUp } from 'lucide-react';

const agents = [
  ['Breidy', 'Orquestador', 'Coordina consultas y conecta evidencia.', 'breidy', Bot],
  ['Lector de facturas', 'Facturas', 'Valida XML y documentos electrónicos.', 'lector-facturas', FileSearch],
  ['Analista de márgenes', 'Análisis', 'Compara costos, ventas y márgenes.', 'analista-margen', TrendingUp],
  ['Generador de reportes', 'Reportes', 'Redacta informes para clientes y equipo.', 'narrador-reportes', FileText],
  ['Chat con documentos', 'Documentos', 'Consulta contratos y PDFs citados.', 'chat-documentos', MessageSquareText],
  ['Dispositor de CSV', 'Datos', 'Asocia columnas y valida cargas.', 'mapa-csv', Table2],
  ['Cumplimiento', 'Fiscal', 'Revisa requisitos costarricenses.', 'cumplimiento', ShieldCheck],
  ['Asistente de soporte', 'Asistencia', 'Resuelve dudas operativas en calma.', 'asistente-soporte', Sparkles]
];

export default function AgentsHubPage() {
  const navigate = useNavigate();
  const [category,setCategory] = useState('Todos');
  const [role,setRole] = useState('Todos');
  const visible = useMemo(() => agents.filter(([,, , ,]) => true).filter((item) => category === 'Todos' || item[1] === category), [category]);
  const categories = ['Todos','Análisis','Facturas','Documentos','Datos','Fiscal','Reportes','Asistencia'];

  return (
    <div className="agent-page">
      <div className="mitis-page-head">
        <div><p>Centro de agentes · San José</p><h1>Agentes serenos</h1></div>
        <div className="agent-filter-row">
          <select value={role} onChange={(e)=>setRole(e.target.value)} aria-label="Filtrar por rol"><option>Todos</option><option>Administrador</option><option>Colaborador</option><option>Cliente</option><option>Auditor</option></select>
        </div>
      </div>
      <div className="agent-categories" aria-label="Categorías">
        {categories.map((item)=><button type="button" className={category===item?'active':''} key={item} onClick={()=>setCategory(item)}>{item}</button>)}
      </div>
      <div className="agent-grid">
        {visible.map(([name,categoryName,purpose,slug,Icon]) => (
          <article className="agent-card" key={name}>
            <div className="agent-card__icon"><Icon size={21}/></div>
            <div className="agent-card__badges"><span className="mitis-status">Operativo</span><span>{categoryName}</span></div>
            <h2>{name}</h2><p>{purpose}</p>
            <div className="agent-card__role"><small>Roles</small><span>{slug==='asistente-soporte'?'Todos':slug==='cumplimiento'?'Administrador · Cliente · Auditor':'Administrador · Colaborador'}</span></div>
            <button type="button" onClick={()=>navigate(slug==='breidy'?'/breidy':`/agentes/${slug}`)}>Abrir agente <ArrowRight size={16}/></button>
          </article>
        ))}
      </div>
    </div>
  );
}
