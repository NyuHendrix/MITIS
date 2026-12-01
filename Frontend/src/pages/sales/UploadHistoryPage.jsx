export default function UploadHistoryPage() {
  const rows=[['ventas-nov.csv','1.012','Completado','30 nov 08:42'],['facturas-3011.xml','128','Completado','30 nov 08:36'],['sinpe-semana.csv','284','En curso…','30 nov 08:21']];
  return <div className="gov-page"><div className="mitis-page-head"><div><p>Ventas</p><h1>Historial de cargas</h1></div></div><section className="mitis-card"><h2>Archivos recientes</h2><table className="mitis-table"><thead><tr><th>Archivo</th><th>Filas</th><th>Estado</th><th>Hora</th></tr></thead><tbody>{rows.map(row=><tr key={row[0]}>{row.map((cell,index)=><td key={cell}>{index===2?<span className="mitis-status">{cell}</span>:cell}</td>)}</tr>)}</tbody></table></section></div>;
}
