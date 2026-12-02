/**
 * @module src/pages/public/LandingPage
 * @responsibility Portada premium con hero, estanterías y banda promocional.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Zap } from 'lucide-react';
import HeroCarousel from '../../components/landing/HeroCarousel.jsx';
import ContentShelf from '../../components/landing/ContentShelf.jsx';
import DetailDialog from '../../components/landing/DetailDialog.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import { COLLECTIONS, CATALOG_ITEMS, getItemsBySlugs } from '../../data/landingData.js';

export default function LandingPage() {
  const [dialogItem, setDialogItem] = useState(null);

  const popularItems = CATALOG_ITEMS.filter((item) =>
    ['breidy-asistente', 'lector-facturas', 'analista-margen', 'pulso-sereno'].includes(item.slug)
  );
  const newItems = CATALOG_ITEMS.filter((item) =>
    ['narrador-reportes', 'cumplimiento-ley8968', 'mapa-csv'].includes(item.slug)
  );

  return (
    <div className="land-page">
      <LandingHeader />
      <main id="main-content">
        <HeroCarousel />

        <ContentShelf
          title="Populares"
          description="Lo que más usan equipos como el tuyo."
          items={popularItems}
          onInfo={setDialogItem}
          seeAllLink="/explorar"
        />

        <section className="land-promo" aria-labelledby="promo-title">
          <div className="land-promo__content">
            <Sparkles size={28} aria-hidden="true" />
            <h2 id="promo-title">Prueba MITIS sin prisa</h2>
            <p>14 días de acceso completo. Sin tarjeta. Sin compromiso.</p>
            <Link className="btn btn--primary" to="/planes">Comenzar prueba <ArrowRight size={16} /></Link>
          </div>
        </section>

        {COLLECTIONS.map((collection) => (
          <ContentShelf
            key={collection.id}
            title={collection.title}
            description={collection.description}
            items={getItemsBySlugs(collection.itemSlugs)}
            onInfo={setDialogItem}
            seeAllLink={`/explorar?coleccion=${collection.slug}`}
          />
        ))}

        <ContentShelf
          title="Novedades"
          description="Lo último que hemos añadido al catálogo."
          items={newItems}
          onInfo={setDialogItem}
          seeAllLink="/explorar?categoria=todo&orden=novedades"
        />

        <section className="land-trust" aria-labelledby="trust-title">
          <h2 id="trust-title">Diseñado para la calma operativa</h2>
          <div className="land-trust__grid">
            <article>
              <Zap size={22} aria-hidden="true" />
              <h3>Automatización consciente</h3>
              <p>Los agentes hacen el trabajo repetitivo para que tú decidas con claridad.</p>
            </article>
            <article>
              <ShieldCheck size={22} aria-hidden="true" />
              <h3>Seguridad conforme a la Ley 8968</h3>
              <p>Tus datos están cifrados y nunca se usan para entrenar modelos.</p>
            </article>
            <article>
              <Sparkles size={22} aria-hidden="true" />
              <h3>Inteligencia explicable</h3>
              <p>Cada respuesta de Breidy muestra sus fuentes y el modo evidencia cuando lo necesitas.</p>
            </article>
          </div>
        </section>
      </main>
      <LandingFooter />
      <DetailDialog open={Boolean(dialogItem)} item={dialogItem} onClose={() => setDialogItem(null)} />
    </div>
  );
}

