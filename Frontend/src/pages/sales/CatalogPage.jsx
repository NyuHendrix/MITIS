import { Edit3 } from 'lucide-react';

export default function CatalogPage() {
  const products = [['Capuccino 12 oz','₡2.750','₡1.280','53,5 %'],['Pan dulce artesano','₡1.850','₡720','61,1 %'],['Combo desayuno','₡4.950','₡2.410','51,3 %'],['Emparedado club','₡3.800','₡1.940','48,9 %']];
  return (
    <div><div className="mitis-page-head"><div><p>Catálogo · Café Central S.A.</p><h1>Productos y canales</h1></div><button className="mitis-button primary">Agregar producto</button></div>
      <section className="mitis-grid-2">
        <article className="mitis-card"><h2>Productos</h2><p className="mitis-card__sub">Precio, costo base y margen</p><table className="mitis-table"><thead><tr><th>Producto</th><th>Precio</th><th>Costo</th><th>Margen</th><th></th></tr></thead><tbody>{products.map(p=><tr key={p[0]}><td><strong>{p[0]}</strong></td><td>{p[1]}</td><td>{p[2]}</td><td>{p[3]}</td><td><button aria-label={`Editar ${p[0]}`}><Edit3 size={14}/></button></td></tr>)}</tbody></table></article>
        <article className="mitis-card"><h2>Canales de cobro</h2><p className="mitis-card__sub">Métodos activos del comercio</p>{[['SINPE Móvil','Operativo','48 %'],['Tarjeta / Datáfono','Operativo','31 %'],['Efectivo','Operativo','21 %']].map(([name,status,pct])=> <div className="mitis-flow" key={name}><span className="mitis-flow__icon">{name.slice(0,1)}</span><div><strong>{name}</strong><small><span className="mitis-status">{status}</span> · {pct}</small></div></div>)}</article>
      </section>
    </div>
  );
}
