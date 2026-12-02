/**
 * @module src/pages/public/CatalogDetailPage
 * @responsibility Ficha de detalle de un elemento del catálogo.
 */
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import { findItemBySlug, CATALOG_ITEMS } from '../../data/landingData.js';

export default function CatalogDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const item = findItemBySlug(slug);

  if (!item) {
    return (
      <div className="land-page">
        <LandingHeader />
        <main id="main-content" className="land-container">
          <div className="land-empty land-empty--large">
            <h1>No encontramos esa ficha</h1>
            <p>Es posible que el enlace esté desactualizado.</p>
            <Link className="btn btn--primary" to="/explorar">Explorar catálogo</Link>
          </div>
        </main>
        <LandingFooter />
      </div>
    );
  }

  const related = CATALOG_ITEMS.filter((i) => i.categorySlug === item.categorySlug && i.slug !== item.slug).slice(0, 3);

  return (
    <div className="land-page">
      <LandingHeader />
      <main id="main-content">
        <section className="detail-hero" aria-labelledby="detail-title">
          <img src={item.image} alt="" className="detail-hero__bg" />
          <div className="detail-hero__veil" />
          <div className="land-container detail-hero__content">
            <button type="button" className="detail-back" onClick={() => navigate(-1)}>
              <ArrowLeft size={16} /> Volver
            </button>
            <span className="detail-hero__eyebrow">{item.category}</span>
            <h1 id="detail-title">{item.title}</h1>
            <p>{item.description}</p>
            <div className="detail-hero__meta">
              <span>{item.level}</span>
              <span>·</span>
              <span>{item.duration}</span>
            </div>
            <Link className="btn btn--primary" to={`/planes?plan=profesional`}>
              Empezar a usarlo <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        <section className="land-container detail-body" aria-labelledby="detail-features-title">
          <div className="detail-features">
            <h2 id="detail-features-title">Capacidades</h2>
            <ul>
              {item.features.map((feature) => (
                <li key={feature}><Check size={18} /> {feature}</li>
              ))}
            </ul>
          </div>
          <aside className="detail-highlights">
            <h2>Destacados</h2>
            <ul>
              {item.highlights.map((highlight) => (
                <li key={highlight}><ShieldCheck size={18} /> {highlight}</li>
              ))}
            </ul>
            <div className="detail-tags">
              {item.tags.map((tag) => <span key={tag} className="chip">{tag}</span>)}
            </div>
          </aside>
        </section>

        {related.length > 0 && (
          <section className="land-container detail-related" aria-labelledby="detail-related-title">
            <h2 id="detail-related-title">También en {item.category}</h2>
            <div className="detail-related__grid">
              {related.map((r) => (
                <article key={r.slug} className="detail-related__card">
                  <img src={r.image} alt="" loading="lazy" />
                  <h3><Link to={`/detalle/${r.slug}`}>{r.title}</Link></h3>
                  <p>{r.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <LandingFooter />
    </div>
  );
}
