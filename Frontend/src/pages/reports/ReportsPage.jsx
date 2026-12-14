import { Download, FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ReportsPage() {
  const { role } = useAuth();
  const reports = [
    ['Cierre consolidado Mayo 2024','PDF','₡8.450.000','12 jun 2024'],
    ['Margen por producto','PDF','34,2 %','8 jun 2024'],
    ['Comprobantes electrónicos','XML / PDF','1.284','30 mayo 2024'],
    ['Ventas por canal','PDF','3 canales','28 mayo 2024']
  ];
  return (
    <div className="gov-page">
      <div className="mitis-page-head"><div><p>Centro de informes</p><h1>Reportes</h1></div>{role !== 'auditor' && <Link className="mitis-button primary" to="/reportes/generar"><Plus size={15}/>Generar reporte</Link>}</div>
      <section className="mitis-card">
        <h2>Historial de reportes</h2><p className="mitis-card__sub">Documentos preparados y descargables</p>
        <div className="gov-report-list">{reports.map(([name,format,value,date])=><div className="gov-report-row" key={name}><span className="gov-report-icon"><FileText size={18}/></span><div><strong>{name}</strong><small>{format} · {date}</small></div><span>{value}</span><button aria-label={`Descargar ${name}`}><Download size={15}/></button></div>)}</div>
      </section>
    </div>
  );
}
