import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { erpApi } from '../../api/erp.api.js';

export default function AutomationsPage() {
  const [cronConfig, setCronConfig] = useState([]);
  const [cronError, setCronError] = useState('');
  useEffect(() => {
    erpApi.cron.list()
      .then(setCronConfig)
      .catch((error) => setCronError(error.message));
  }, []);

  const flows=[
    ['Lectura de facturas electrónicas','Correo entrante · cada 15 min','Completado'],
    ['Sincronización BCCR','06:00 a. m. diario','Completado'],
    ['Depuración Ley 8968','Domingo 23:30','Completado'],
    ['Reportes a correo','Cada 15 días · 08:00 UTC',cronConfig.find((item) => item.codigo === 'reportes_15_dias')?.activo ? 'Activo' : 'Inactivo'],
    ['Reportes de cierre','Último día del mes · 08:00 UTC',cronConfig.find((item) => item.codigo === 'reportes_fin_mes')?.activo ? 'Activo' : 'Inactivo']
  ];
  return <div className="gov-page"><div className="mitis-page-head"><div><p>n8n · San José CR-01</p><h1>Automatizaciones</h1></div></div><section className="mitis-card"><h2>Flujos programados</h2><p className="mitis-card__sub">Operación serena y trazable</p>{cronError && <p role="alert">{cronError}</p>}{flows.map(([name,schedule,status])=><div className="mitis-flow" key={name}><div><strong>{name}</strong><small>{schedule}</small></div><span className="mitis-status">{status}</span><button aria-label={`Probar ${name}`}><Play size={14}/></button></div>)}</section><div style={{marginTop:14,border:'1px solid var(--dash-border)',borderRadius:16,padding:16,background:'var(--dash-paper)'}}><strong>Cero fricción, pura vida</strong><p>Las pruebas manuales conservan bitácora y no modifican registros fiscales existentes.</p></div></div>;
}
