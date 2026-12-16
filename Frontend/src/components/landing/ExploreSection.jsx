/**
 * @module src/components/landing/ExploreSection
 * @responsibility Sección Explorar de la landing page con búsqueda, filtros por categoría y tarjetas.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { CATEGORIES, CATALOG_ITEMS } from '../../data/landingData.js';
import ExploreIllustration from './ExploreIllustration.jsx';

const ITEM_BADGES = {
  'breidy-asistente': 'Conversacional',
  'lector-facturas': 'Facturas',
  'analista-margen': 'Actualización diaria',
  'narrador-reportes': 'Reportes',
  'cumplimiento-ley8968': 'Siempre activo',
  'pulso-sereno': 'Diario',
  'mapa-csv': 'Por carga',
  'asistente-soporte': '24/7',
  'consulta-contribuyentes': 'Instantánea',
  'tipos-cambio': 'Diaria',
  'reporte-iva': 'Mensual',
  'cierre-mensual': 'Mensual'
};

export default function ExploreSection({ onInfo, activeCategory: controlledCategory, onCategoryChange }) {
  const [internalCategory, setInternalCategory] = useState('todo');
  const [searchQuery, setSearchQuery] = useState('');

  const activeCategory = controlledCategory ?? internalCategory;
  const setActiveCategory = (slug) => {
    if (onCategoryChange) {
      onCategoryChange(slug);
    } else {
      setInternalCategory(slug);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = { todo: CATALOG_ITEMS.length };
    for (const item of CATALOG_ITEMS) {
      counts[item.categorySlug] = (counts[item.categorySlug] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATALOG_ITEMS.filter((item) => {
      const matchesCategory = activeCategory === 'todo' || item.categorySlug === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      const badge = ITEM_BADGES[item.slug] || '';
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        badge.toLowerCase().includes(q) ||
        item.tags?.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, searchQuery]);

  const filterTabs = useMemo(
    () => [
      { id: 'todo', label: 'Todo', count: categoryCounts.todo || 0 },
      ...CATEGORIES.map((cat) => ({
        id: cat.slug,
        label: cat.name,
        count: categoryCounts[cat.slug] || 0
      }))
    ],
    [categoryCounts]
  );

  const resetFilters = () => {
    setActiveCategory('todo');
    setSearchQuery('');
  };

  return (
    <section className="land-explore" id="explorar" aria-labelledby="explore-title">
      <div className="land-explore__inner">
        <div className="land-explore__header">
          <div className="land-explore__heading">
            <h2 id="explore-title">Explorar</h2>
            <p>Descubre y activa herramientas, agentes y soluciones para automatizar tu negocio</p>
          </div>

          <div className="land-explore__search">
            <Search size={17} className="land-explore__search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar herramientas, agentes o plantillas..."
              aria-label="Buscar herramientas, agentes o plantillas"
            />
            {searchQuery && (
              <button
                type="button"
                className="land-explore__search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="land-explore__filters" role="group" aria-label="Filtrar por categoría">
          {filterTabs.map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`land-explore__pill${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => setActiveCategory(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="land-explore__pill-count">{tab.count}</span>
              </button>
            );
          })}
        </div>

        {filteredItems.length > 0 ? (
          <div className="land-explore__grid" aria-live="polite">
            {filteredItems.map((item) => {
              const badge = ITEM_BADGES[item.slug] || item.duration;
              return (
                <article key={item.slug} className="land-explore__card">
                  <button
                    type="button"
                    className="land-explore__card-media"
                    onClick={() => onInfo?.(item)}
                    aria-label={`Vista rápida de ${item.title}`}
                  >
                    <ExploreIllustration slug={item.slug} />
                  </button>

                  <div className="land-explore__card-body">
                    <span className="land-explore__badge">{badge}</span>
                    <h3>
                      <Link to={`/detalle/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p>{item.description}</p>
                    <Link className="land-explore__card-link" to={`/detalle/${item.slug}`}>
                      <span>Ver ficha</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="land-explore__empty" role="status">
            <p>No encontramos herramientas que coincidan con tu búsqueda.</p>
            <button type="button" onClick={resetFilters}>
              Limpiar filtros
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
