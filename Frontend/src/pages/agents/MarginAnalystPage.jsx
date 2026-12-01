export default function MarginAnalystPage() {
  const rows=[['Cappuccino 12 oz','53,5 %','₡148.500'],['Pan dulce artesano','61,1 %','₡86.240'],['Combo desayuno','51,3 %','₡228.900'],['Emparedado club','48,9 %','₡94.800']];
  return <div className="gov-page"><div className="mitis-page-head"><div><p>Agente de análisis</p><h1>Analista de márgenes</h1></div></div><section className="mitis-card"><h2>Margen por producto</h2><p className="mitis-card__sub">Periodo noviembre 2026</p><table className="mitis-table"><thead><tr><th>Producto</th><th>Margen</th><th>Contribución</th></tr></thead><tbody>{rows.map(([name,margin,value])=><tr key={name}><td><strong>{name}</strong></td><td>{margin}</td><td>{value}</td></tr>)}</tbody></table></section></div>;
}
