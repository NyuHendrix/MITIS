/**
 * @module src/components/landing/CatalogCard
 * @responsibility Tarjeta de catálogo con hover, metadatos y diálogo de detalle.
 */
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';

export default function CatalogCard({ item, onInfo }) {
  return (
    <article className="catalog-card">
      <Link to={`/detalle/${item.slug}`} className="catalog-card__media">
        <img
          src={item.image}
          alt={`${item.title} - ${item.category}`}
          loading="lazy"
          width="320"
          height="180"
        />
        <div className="catalog-card__overlay" aria-hidden="true" />
      </Link>
      <div className="catalog-card__body">
        <div className="catalog-card__meta">
          <span>{item.category}</span>
          <span>·</span>
          <span>{item.duration}</span>
        </div>
        <h3><Link to={`/detalle/${item.slug}`}>{item.title}</Link></h3>
        <p>{item.description}</p>
        <div className="catalog-card__actions">
          <Link className="catalog-card__link" to={`/detalle/${item.slug}`}>Ver ficha</Link>
          <button
            type="button"
            className="catalog-card__info-btn"
            aria-label={`Más información sobre ${item.title}`}
            onClick={() => onInfo(item)}
          >
            <Info size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
