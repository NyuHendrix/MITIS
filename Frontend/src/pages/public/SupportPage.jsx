/** Centro de ayuda público y accesible de MITIS. */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckSquare, Clock3, Headphones, MessageCircle, Search, Send, ShieldCheck } from 'lucide-react';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import accessRecoveryImage from '../../img/AccesoRecuperacion.jpeg';
import productSupportImage from '../../img/SoporteDeProducto.jpeg';

const HELP_TOPICS = [
  { title: 'Acceso y recuperación', text: 'Recupera tu contraseña, ingresa con Google o conoce cómo proteger tu cuenta.', action: 'Ir a acceso', to: '/ingresar', icon: CheckSquare, image: accessRecoveryImage },
  { title: 'Soporte de producto y cuenta', text: 'Encuentra orientación sobre CSV, facturas, Modo Evidencia y la bóveda local.', action: 'Abrir asistente', to: '/agentes/asistente-soporte', icon: Headphones, image: productSupportImage }
];

const FAQS = [
  { question: 'No puedo ingresar a mi cuenta', answer: 'Comprueba tu correo y contraseña. Si no recuerdas la clave, usa “¿Olvidaste tu contraseña?” para recibir el enlace de recuperación.' },
  { question: '¿Cómo cargo un archivo CSV?', answer: 'Después de ingresar, abre Cargar CSV desde el panel. El asistente revisará las columnas antes de guardar los datos.' },
  { question: '¿MITIS protege mis datos?', answer: 'Sí. MITIS aplica controles de acceso y resguarda los datos conforme a la Ley 8968. Nunca compartas tu contraseña por soporte.' },
  { question: '¿Qué es el Modo Evidencia?', answer: 'Es la vista que muestra los datos y fuentes que respaldan una respuesta para que puedas revisarla con claridad.' }
];

export default function SupportPage() {
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(null);
  const [sent, setSent] = useState(false);
  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('es');
    return term ? FAQS.filter((item) => `${item.question} ${item.answer}`.toLocaleLowerCase('es').includes(term)) : FAQS;
  }, [query]);

  return (
    <div className="land-page support-page">
      <LandingHeader />
      <main id="main-content" className="support-page__main">
        <section className="support-hero" aria-labelledby="support-page-title">
          <p className="support-kicker">Soporte y contacto · Costa Rica</p>
          <h1 id="support-page-title">Estamos aquí para ayudarte con calma</h1>
          <p>Elige el canal que mejor se adapte a lo que necesitas hoy.</p>
          <label className="support-search">
            <Search size={19} aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busca ayuda sobre tu cuenta o MITIS" aria-label="Buscar en el centro de ayuda" />
          </label>
        </section>

        <section className="support-options" aria-label="Canales de soporte">
          {HELP_TOPICS.map(({ title, text, action, to, icon: Icon, image }) => (
            <article className="support-option" key={title}>
              <img className="support-option__image" src={image} alt="" aria-hidden="true" />
              <div className="support-option__content">
                <span className="support-option__icon"><Icon size={25} /></span>
                <h2>{title}</h2>
                <p>{text}</p>
                <Link className="btn btn--primary" to={to}>{action} <ArrowRight size={16} /></Link>
              </div>
            </article>
          ))}
        </section>

        <section className="support-help" aria-labelledby="support-faq-title">
          <div>
            <p className="support-kicker">Centro de ayuda</p>
            <h2 id="support-faq-title">Respuestas claras, cuando las necesitas</h2>
          </div>
          <div className="support-faqs">
            {results.length ? results.map((item, index) => {
              const isOpen = openFaq === index;
              return <article key={item.question} className={`support-faq ${isOpen ? 'is-open' : ''}`}>
                <button type="button" onClick={() => setOpenFaq(isOpen ? null : index)} aria-expanded={isOpen}>
                  <span>{item.question}</span><span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && <p>{item.answer}</p>}
              </article>;
            }) : <p className="support-no-results">No encontramos una respuesta. Escríbenos y te orientamos.</p>}
          </div>
        </section>

        <section className="support-contact" aria-labelledby="support-contact-title">
          <div>
            <span className="support-option__icon"><MessageCircle size={25} /></span>
            <h2 id="support-contact-title">¿Aún necesitas ayuda?</h2>
            <p>Cuéntanos brevemente qué está pasando. Prepararemos tu solicitud para que puedas compartirla con el equipo.</p>
            <div className="support-contact__meta"><span><Clock3 size={16} /> Lun–Vie, 8:00 a.m. – 5:00 p.m.</span><span><ShieldCheck size={16} /> Resguardo Ley N.º 8968</span></div>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
            <label>Correo de contacto<input type="email" required placeholder="tu@correo.cr" /></label>
            <label>¿Cómo podemos ayudarte?<textarea required rows="4" placeholder="Describe tu consulta sin incluir contraseñas ni datos sensibles." /></label>
            <button className="btn btn--primary" type="submit"><Send size={16} /> Enviar solicitud</button>
            {sent && <p className="support-sent" role="status">Solicitud preparada. Puedes usar el asistente o compartir estos datos con el canal oficial de MITIS.</p>}
          </form>
        </section>

        <section className="support-reassurance" aria-label="Información de atención">
          <span><Clock3 size={18} /> Atención en Costa Rica · Lun–Vie 8:00 a.m. – 5:00 p.m.</span>
          <span><CalendarDays size={18} /> Te acompañamos paso a paso</span>
          <span><ShieldCheck size={18} /> Canal seguro y privado</span>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
