/** @module src/pages/public/SearchPage @responsibility Catálogo público MITIS. */
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { CATEGORIES, searchItems, getCategoryCount } from '../../data/landingData.js';
import breidyImage from '../../img/landing slide/Breidy.jpeg';
import marginImage from '../../img/landing slide/margenReal.jpeg';
import integrationImage from '../../img/screen-6.png';
import privacyImage from '../../img/landing slide/privacidadDatos.jpeg';
import templateImage from '../../img/screen-11.png';

const CATEGORY_IMAGES = { agentes: breidyImage, analisis: marginImage, integraciones: integrationImage, cumplimiento: privacyImage, plantillas: templateImage };

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('categoria') || 'todo';
  const query = searchParams.get('q') || '';
  const results = searchItems(query, category);
  const categoryCards = CATEGORIES
    .map((item) => ({ ...item, items: results.filter((result) => result.categorySlug === item.slug) }))
    .filter((item) => item.items.length > 0);

  const selectCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'todo') next.delete('categoria'); else next.set('categoria', slug);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="catalog-page">
      <main id="main-content" className="catalog-page__content">
        <section className="catalog-page__hero" aria-labelledby="catalog-title">
          <span className="catalog-page__eyebrow">Catálogo</span>
          <h1 id="catalog-title">Explora los agentes y herramientas MITIS</h1>
          <p>Descubre cómo organizar, analizar y cumplir con calma.</p>
        </section>

        <section className="catalog-page__filters" aria-label="Filtrar por categoría">
          <button type="button" className={category === 'todo' ? 'active' : ''} onClick={() => selectCategory('todo')} aria-pressed={category === 'todo'}>Todo <span>{getCategoryCount('todo')}</span></button>
          {CATEGORIES.map((item) => <button key={item.slug} type="button" className={category === item.slug ? 'active' : ''} onClick={() => selectCategory(item.slug)} aria-pressed={category === item.slug}>{item.name} <span>{getCategoryCount(item.slug)}</span></button>)}
        </section>

        {query && <p className="catalog-page__result">Resultados para “{query}” · {results.length} encontrados</p>}
        <section className="catalog-page__grid" aria-label="Herramientas del catálogo">
          {categoryCards.map((item) => <CatalogCategoryCard key={item.slug} category={item} />)}
          {!categoryCards.length && <div className="catalog-page__empty"><p>No encontramos herramientas para esta búsqueda.</p><Link to="/buscar">Ver todo el catálogo</Link></div>}
        </section>

        <section className="catalog-page__cta" aria-labelledby="catalog-cta-title">
          <h2 id="catalog-cta-title">¿Listo para empezar?</h2>
          <p>Prueba MITIS 7 días gratis y activa los agentes que tu negocio necesita.</p>
          <Link to="/planes">Ver planes <ArrowRight size={15} /></Link>
        </section>
      </main>
    </div>
  );
}

function CatalogCategoryCard({ category }) {
  return <article className={`catalog-category-card catalog-category-card--${category.slug}`}>
    <div className="catalog-category-card__visual"><img src={CATEGORY_IMAGES[category.slug] || category.items[0].image} alt="" /><span>{category.items.length} {category.items.length === 1 ? 'herramienta' : 'herramientas'}</span></div>
    <div className="catalog-category-card__body">
      <h2>{category.name}</h2><p>{category.description}</p>
      <ul>{category.items.map((item) => <li key={item.slug}><Check size={13} aria-hidden="true" /><div><Link to={`/detalle/${item.slug}`}>{item.title}</Link><small>{item.description}</small></div><em>{item.duration}</em></li>)}</ul>
      <Link className="catalog-category-card__link" to={`/buscar?categoria=${category.slug}`}>Ver herramientas <ArrowRight size={15} /></Link>
    </div>
  </article>;
}
