/**
 * @module src/pages/public/ExplorePage
 * @responsibility Catálogo general con filtros por categoría.
 */
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import CatalogCard from '../../components/landing/CatalogCard.jsx';
import DetailDialog from '../../components/landing/DetailDialog.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import { CATEGORIES, searchItems, getCategoryCount } from '../../data/landingData.js';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('categoria') || 'todo';
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [dialogItem, setDialogItem] = useState(null);

  const items = searchItems('', activeCategory);

  const selectCategory = (slug) => {
    setActiveCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'todo') next.delete('categoria');
    else next.set('categoria', slug);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="land-page">
      <LandingHeader />
      <main id="main-content" className="land-container">
        <section className="land-hero land-hero--small" aria-labelledby="explore-title">
          <span className="land-hero__eyebrow">Catálogo</span>
          <h1 id="explore-title">Explora los agentes y herramientas MITIS</h1>
          <p>Descubre cómo organizar, analizar y cumplir con calma.</p>
        </section>

        <section className="explore-filters" aria-label="Filtrar por categoría">
          <button
            type="button"
            className={activeCategory === 'todo' ? 'active' : ''}
            onClick={() => selectCategory('todo')}
            aria-pressed={activeCategory === 'todo'}
          >
            Todo <span>{getCategoryCount('todo')}</span>
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              className={activeCategory === cat.slug ? 'active' : ''}
              onClick={() => selectCategory(cat.slug)}
              aria-pressed={activeCategory === cat.slug}
            >
              {cat.name} <span>{getCategoryCount(cat.slug)}</span>
            </button>
          ))}
        </section>

        <section className="explore-grid" aria-label="Resultados del catálogo">
          {items.length > 0 ? (
            items.map((item) => <CatalogCard key={item.slug} item={item} onInfo={setDialogItem} />)
          ) : (
            <div className="land-empty">
              <p>No hay elementos en esta categoría.</p>
              <button type="button" className="btn btn--ghost" onClick={() => selectCategory('todo')}>Ver todo el catálogo</button>
            </div>
          )}
        </section>

        <section className="land-cta-band" aria-labelledby="explore-cta-title">
          <h2 id="explore-cta-title">¿Listo para empezar?</h2>
          <p>Prueba MITIS 14 días gratis y activa los agentes que tu negocio necesita.</p>
          <Link className="btn btn--primary" to="/planes">Ver planes <ArrowRight size={16} /></Link>
        </section>
      </main>
      <LandingFooter />
      <DetailDialog open={Boolean(dialogItem)} item={dialogItem} onClose={() => setDialogItem(null)} />
    </div>
  );
}
