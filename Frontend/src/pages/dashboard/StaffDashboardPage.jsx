import { Link } from 'react-router-dom';
import { ArrowRight, Bot, FileClock, FileUp, History, Landmark } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const shortcuts = [
  ['Registrar información', 'Cargar', 'CSV, XML o comprobantes', '/ventas/cargar', FileUp],
  ['Seguimiento', 'Historial', 'Revisa cargas y su estado', '/ventas/historial', History],
  ['Preparar archivo', 'Mapear', 'Relaciona columnas antes de importar', '/agentes/mapa-csv', FileClock],
  ['Consultar fuentes', 'Integraciones', 'Hacienda y tipo de cambio', '/integraciones', Landmark]
];
export default function StaffDashboardPage() {
  const { user } = useAuth(); const name = user?.fullName?.split(' ')[0] || 'equipo';
  return <div className="role-dashboard">
    <header className="mitis-page-head"><div><p>Espacio de trabajo</p><h1>Hola, {name}</h1><p className="mitis-card__sub">Registra, valida y da seguimiento a la información del negocio.</p></div><Link className="mitis-button primary" to="/ventas/cargar"><FileUp size={15} />Nueva carga</Link></header>
    <section className="mitis-kpi-grid" aria-label="Accesos de trabajo">{shortcuts.map(([label, title, description, to, Icon]) => <Link className="mitis-kpi mitis-kpi-link" to={to} key={title}><div className="mitis-kpi__head"><span>{label}</span><Icon size={16} /></div><strong>{title}</strong><small>{description}</small></Link>)}</section>
    <section className="mitis-grid-2"><article className="mitis-card"><h2>Flujo de trabajo</h2><p className="mitis-card__sub">Un orden simple para que los datos lleguen listos para el análisis.</p><div className="mitis-flow"><span className="mitis-flow__icon">1</span><div><strong>Prepara el archivo</strong><small>Revisa columnas y formato antes de cargar.</small></div><Link to="/agentes/mapa-csv"><ArrowRight size={15} /></Link></div><div className="mitis-flow"><span className="mitis-flow__icon">2</span><div><strong>Importa y valida</strong><small>Corrige registros que no superen la validación.</small></div><Link to="/ventas/cargar"><ArrowRight size={15} /></Link></div><div className="mitis-flow"><span className="mitis-flow__icon">3</span><div><strong>Confirma el resultado</strong><small>Consulta el historial al finalizar la carga.</small></div><Link to="/ventas/historial"><ArrowRight size={15} /></Link></div></article><article className="mitis-card"><h2>¿Necesitas apoyo?</h2><p className="mitis-card__sub">Breidy puede ayudarte a entender un dato o a encontrar el siguiente paso.</p><div className="mitis-breidy-recommend"><img src="/src/img/chatBot.jpeg" alt="Ilustración de Breidy" /><div><strong>Asistente Breidy</strong><p>Consulta sobre ventas, documentos o herramientas disponibles.</p><Link className="mitis-button secondary" to="/breidy"><Bot size={15} />Abrir Breidy</Link></div></div></article></section>
  </div>;
}
