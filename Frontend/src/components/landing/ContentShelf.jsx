/**
 * @module src/components/landing/ContentShelf
 * @responsibility Estantería horizontal de tarjetas con controles y scroll táctil.
 */
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CatalogCard from './CatalogCard.jsx';

export default function ContentShelf({ title, description, items, onInfo, seeAllLink = '/explorar' }) {
  const track = useRef(null);

  const scrollBy = (direction) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector('.catalog-card');
    const delta = (card?.offsetWidth || 280) + 16;
    el.scrollTo({ left: el.scrollLeft + direction * delta, behavior: 'smooth' });
  };

  return (
    <section className="content-shelf" aria-labelledby={`shelf-${title}`}>
      <div className="content-shelf__head">
        <div>
          <h2 id={`shelf-${title}`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <Link className="content-shelf__all" to={seeAllLink}>Ver todo</Link>
      </div>
      <div className="content-shelf__viewport">
        <button
          type="button"
          className="content-shelf__arrow content-shelf__arrow--prev"
          aria-label={`Anterior en ${title}`}
          onClick={() => scrollBy(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <div className="content-shelf__track" ref={track} tabIndex="0" aria-label={`Tarjetas de ${title}`}>
          {items.map((item) => (
            <CatalogCard key={item.slug} item={item} onInfo={onInfo} />
          ))}
        </div>
        <button
          type="button"
          className="content-shelf__arrow content-shelf__arrow--next"
          aria-label={`Siguiente en ${title}`}
          onClick={() => scrollBy(1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}
