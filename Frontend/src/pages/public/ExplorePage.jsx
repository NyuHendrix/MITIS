/**
 * @module src/pages/public/ExplorePage
 * @responsibility Catálogo general con filtros por categoría.
 */
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ExploreSection from '../../components/landing/ExploreSection.jsx';
import DetailDialog from '../../components/landing/DetailDialog.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('categoria') || 'todo';
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [dialogItem, setDialogItem] = useState(null);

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
      <main id="main-content">
        <ExploreSection
          onInfo={setDialogItem}
          activeCategory={activeCategory}
          onCategoryChange={selectCategory}
        />

        <div className="land-container">
          <section className="land-cta-band" aria-labelledby="explore-cta-title">
            <h2 id="explore-cta-title">¿Listo para empezar?</h2>
            <p>Prueba MITIS 7 días gratis y activa los agentes que tu negocio necesita.</p>
            <Link className="btn btn--primary" to="/planes">Ver planes <ArrowRight size={16} /></Link>
          </section>
        </div>
      </main>
      <LandingFooter />
      <DetailDialog open={Boolean(dialogItem)} item={dialogItem} onClose={() => setDialogItem(null)} />
    </div>
  );
}
