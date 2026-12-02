/**
 * @module src/pages/public/SearchPage
 * @responsibility Búsqueda con query en URL, filtros y estados vacíos/cargando/error.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import SearchField from '../../components/landing/SearchField.jsx';
import CatalogCard from '../../components/landing/CatalogCard.jsx';
import DetailDialog from '../../components/landing/DetailDialog.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import { CATEGORIES, searchItems, getCategoryCount } from '../../data/landingData.js';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dialogItem, setDialogItem] = useState(null);

  const query = searchParams.get('q') || '';
  const category = searchParams.get('categoria') || 'todo';

  const [results, setResults] = useState(() => searchItems(query, category));

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    // Simula latencia de backend; reemplazar por fetch real cuando exista endpoint.
    const timeout = window.setTimeout(() => {
      try {
        const found = searchItems(query, category);
        if (alive) setResults(found);
      } catch {
        if (alive) setError('No pudimos completar la búsqueda. Inténtalo de nuevo.');
      } finally {
        if (alive) setLoading(false);
      }
    }, 300);
    return () => { alive = false; window.clearTimeout(timeout); };
  }, [query, category]);

  const handleSearch = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value.trim()) next.set('q', value.trim());
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const selectCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'todo') next.delete('categoria');
    else next.set('categoria', slug);
    setSearchParams(next, { replace: true });
  };

  const clearQuery = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="land-page">
      <LandingHeader />
      <main id="main-content" className="land-container">
        <section className="land-hero land-hero--small" aria-labelledby="search-title">
          <span className="land-hero__eyebrow">Búsqueda</span>
          <h1 id="search-title">¿Qué estás buscando?</h1>
          <SearchField initialValue={query} onSearch={handleSearch} />
        </section>

        <section className="explore-filters" aria-label="Filtrar resultados por categoría">
          <button
            type="button"
            className={category === 'todo' ? 'active' : ''}
            onClick={() => selectCategory('todo')}
            aria-pressed={category === 'todo'}
          >
            Todo <span>{getCategoryCount('todo')}</span>
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              className={category === cat.slug ? 'active' : ''}
              onClick={() => selectCategory(cat.slug)}
              aria-pressed={category === cat.slug}
            >
              {cat.name} <span>{getCategoryCount(cat.slug)}</span>
            </button>
          ))}
        </section>

        <section className="search-status" aria-live="polite">
          {loading && <p className="land-loading">Buscando…</p>}
          {error && <p className="land-error" role="alert">{error}</p>}
          {!loading && !error && (
            <p className="search-status__count">
              {query ? `Resultados para "${query}"` : 'Explora el catálogo'}
              {category !== 'todo' && ` en ${CATEGORIES.find((c) => c.slug === category)?.name || ''}`}
              <span> · {results.length} encontrados</span>
            </p>
          )}
        </section>

        <section className="explore-grid" aria-label="Resultados de búsqueda">
          {!loading && results.length > 0 && results.map((item) => (
            <CatalogCard key={item.slug} item={item} onInfo={setDialogItem} />
          ))}
          {!loading && results.length === 0 && (
            <div className="land-empty">
              <SearchIcon size={40} aria-hidden="true" />
              <p>No encontramos resultados{query && ` para "${query}"`}.</p>
              {query && <button type="button" className="btn btn--ghost" onClick={clearQuery}>Limpiar búsqueda</button>}
            </div>
          )}
        </section>
      </main>
      <LandingFooter />
      <DetailDialog open={Boolean(dialogItem)} item={dialogItem} onClose={() => setDialogItem(null)} />
    </div>
  );
}
