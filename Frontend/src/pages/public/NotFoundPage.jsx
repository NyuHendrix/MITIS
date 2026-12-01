import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
export default function NotFoundPage() {
  return <main className="gov-state"><section className="gov-state-card"><img className="gov-not-found-mascot" src="/src/img/searching.jpeg" alt="Breidy buscando"/><span className="gov-state-chip">404 · Página no encontrada</span><h1>No encontramos este camino</h1><p>Esta dirección no está disponible. Podemos volver contigo al inicio.</p><Link className="mitis-button primary" to="/">Volver al inicio <ArrowRight size={16}/></Link></section></main>;
}
