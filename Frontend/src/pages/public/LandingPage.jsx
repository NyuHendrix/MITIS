import { Link } from 'react-router-dom';
import { ArrowRight, Download, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import SplitText from '../../components/reactbits/SplitText.jsx';
import Magnet from '../../components/reactbits/Magnet.jsx';

export default function LandingPage() {
  return (
    <main className="gov-land">
      <nav className="gov-land-nav"><Link className="gov-land-brand" to="/"><img src="/src/img/MITIS-Logo.jpeg" alt=""/><strong>MITIS</strong></Link><div><Link to="/ingresar">Ingresar</Link><Magnet><Link className="mitis-button primary" to="/registro">Crear cuenta</Link></Magnet></div></nav>
      <section className="gov-land-hero"><div><span>Para PYMES de Costa Rica</span><SplitText text="Tus ventas, explicadas con calma" tag="h1" className="gov-land-hero__title" /><p>Agentes de IA que organizan tus datos y te ayudan a decidir sin perder el ritmo.</p><Magnet><Link className="mitis-button primary" to="/registro">Comienza con calma <ArrowRight size={16}/></Link></Magnet></div><img src="/src/img/chatBot.jpeg" alt="Breidy"/></section>
      <section className="gov-land-steps"><h2>Cómo funciona</h2><div>{[['1','Carga el CSV',Upload],['2','Pregúntale a Breidy',Sparkles],['3','Descarga tu reporte',Download]].map(([number,title,Icon])=><article key={title}><span>{number}</span><Icon size={22}/><strong>{title}</strong></article>)}</div></section>
      <section className="gov-land-trust"><article><Sparkles size={22}/><h2>Transparencia radical</h2><p>Modo Evidencia muestra la consulta, las filas procesadas y el hash criptográfico.</p></article><article><ShieldCheck size={22}/><h2>Seguridad y respaldo</h2><p>Protección conforme a la Ley N.º 8968, cifrado SHA-256 y TLS 1.3.</p></article></section>
      <section className="gov-land-final"><h2>Tu calma, a la velocidad de la luz.</h2><p>Sereno en apariencia, eficaz en resultado.</p><Link className="mitis-button primary" to="/registro">Crear mi cuenta <ArrowRight size={16}/></Link></section>
    </main>
  );
}
