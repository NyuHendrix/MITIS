/**
 * @module src/pages/public/ExplorePage
 * @responsibility Catálogo general con filtros por categoría.
 */
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import { CATEGORIES, searchItems, getCategoryCount } from '../../data/landingData.js';
import breidyImage from '../../img/landing slide/Breidy.jpeg';
import marginImage from '../../img/landing slide/margenReal.jpeg';
import integrationImage from '../../img/screen-6.png';
import privacyImage from '../../img/landing slide/privacidadDatos.jpeg';
import templateImage from '../../img/screen-11.png';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('categoria') || 'todo';
  const [activeCategory, setActiveCategory] = useState(initialCategory);

  const items = searchItems('', activeCategory);
  const categoryCards = CATEGORIES
    .map((category) => ({ ...category, items: items.filter((item) => item.categorySlug === category.slug) }))
    .filter((category) => category.items.length > 0);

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
          {categoryCards.length > 0 ? (
            categoryCards.map((category) => <CatalogCategoryCard key={category.slug} category={category} />)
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
    </div>
  );
}

const CATEGORY_IMAGES = {
  agentes: breidyImage,
  analisis: marginImage,
  integraciones: integrationImage,
  cumplimiento: privacyImage,
  plantillas: templateImage,
};

function CatalogCategoryCard({ category }) {
  const { items } = category;
  return (
    <article className={`catalog-category-card catalog-category-card--${category.slug}`}>
      <div className="catalog-category-card__visual">
        <img src={CATEGORY_IMAGES[category.slug] || items[0].image} alt="" />
        <span>{items.length} {items.length === 1 ? 'herramienta' : 'herramientas'}</span>
      </div>
      <div className="catalog-category-card__body">
        <h2>{category.name}</h2>
        <p>{category.description}</p>
        <ul>
          {items.map((item) => (
            <li key={item.slug}>
              <Check size={13} aria-hidden="true" />
              <div>
                <Link to={`/detalle/${item.slug}`}>{item.title}</Link>
                <small>{item.description}</small>
              </div>
              <em>{item.duration}</em>
            </li>
          ))}
        </ul>
        <Link className="catalog-category-card__link" to={`/buscar?categoria=${category.slug}`}>
          Ver herramientas <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
