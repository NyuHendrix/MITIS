/**
 * @module src/pages/public/LandingPage
 * @responsibility Portada pública con hero, catálogo curado, confianza y planes.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Zap, Check } from 'lucide-react';
import AnimatedContent from '../../components/AnimatedContent.jsx';
import HeroCarousel from '../../components/landing/HeroCarousel.jsx';
import CatalogCard from '../../components/landing/CatalogCard.jsx';
import DetailDialog from '../../components/landing/DetailDialog.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import Topography from '../../components/Topography.jsx';
import { COLLECTIONS, PLANS, getItemsBySlugs } from '../../data/landingData.js';

const formatMonthlyPrice = (plan) => new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: plan.currency,
  maximumFractionDigits: 0
}).format(plan.priceMonthly);

export default function LandingPage() {
  const [dialogItem, setDialogItem] = useState(null);
  const [activeCollectionId, setActiveCollectionId] = useState(COLLECTIONS[0].id);
  const activeCollection = COLLECTIONS.find(({ id }) => id === activeCollectionId) ?? COLLECTIONS[0];
  const activeItems = getItemsBySlugs(activeCollection.itemSlugs);

  return (
    <div className="land-page land-page--home">
      <div className="land-topography-layer" aria-hidden="true">
        <Topography
          color="#7fa383"
          lineCount={12}
          lineWidth={0.8}
          majorLines={false}
          foreground={0.12}
          detail={0.16}
          speed={0.04}
          morph={0.015}
          glow={0.12}
          depthOfField={0.12}
          fog={0.68}
          brightness={0.7}
          opacity={0.18}
          mouseInteraction={false}
          intro={false}
          dpr={0.65}
        />
      </div>
      <LandingHeader />
      <main id="main-content">
        <HeroCarousel />

        <section className="land-discovery" aria-labelledby="discovery-title">
          <div className="land-discovery__inner">
            <AnimatedContent className="land-discovery__intro" distance={28} duration={0.65}>
              <div>
                <span className="land-eyebrow">Herramientas para cada momento</span>
                <h2 id="discovery-title">Menos tareas repetidas. Más claridad para decidir.</h2>
              </div>
              <div className="land-discovery__summary">
                <p>Explora soluciones prácticas para ordenar tus datos, cuidar tu operación y avanzar a tu ritmo.</p>
                <Link to="/explorar">Explorar catálogo <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
            </AnimatedContent>

            <div className="land-discovery__filters" role="group" aria-label="Filtrar herramientas por necesidad">
              {COLLECTIONS.map((collection) => (
                <button
                  type="button"
                  key={collection.id}
                  className={`land-discovery__filter${activeCollectionId === collection.id ? ' is-active' : ''}`}
                  aria-pressed={activeCollectionId === collection.id}
                  onClick={() => setActiveCollectionId(collection.id)}
                >
                  {collection.title}
                </button>
              ))}
            </div>

            <div className="land-discovery__selection" aria-live="polite">
              <div>
                <span>{activeCollection.description}</span>
                <strong>{String(activeItems.length).padStart(2, '0')} herramientas</strong>
              </div>
              <Link to={`/explorar?coleccion=${activeCollection.slug}`}>
                Ver colección <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <AnimatedContent
              key={activeCollection.id}
              className="land-discovery__grid"
              distance={24}
              duration={0.55}
              stagger={0.1}
            >
              {activeItems.map((item) => (
                <CatalogCard key={item.slug} item={item} onInfo={setDialogItem} />
              ))}
            </AnimatedContent>
          </div>
        </section>

        <section className="land-trust" aria-labelledby="trust-title">
          <div className="land-trust__inner">
            <AnimatedContent className="land-trust__intro" distance={24} duration={0.65}>
              <span className="land-eyebrow">Tecnología con intención</span>
              <h2 id="trust-title">Diseñada para que trabajes con más calma.</h2>
              <p>Automatización útil, controles claros y respuestas que puedes verificar.</p>
            </AnimatedContent>
            <AnimatedContent className="land-trust__grid" distance={20} duration={0.55} stagger={0.12}>
              <article>
                <Zap size={21} aria-hidden="true" />
                <h3>Automatización con criterio</h3>
                <p>Menos captura y tareas repetidas; más tiempo para decidir.</p>
              </article>
              <article>
                <ShieldCheck size={21} aria-hidden="true" />
                <h3>Tus datos, siempre tuyos</h3>
                <p>Cifrados y protegidos con controles alineados a la Ley 8968.</p>
              </article>
              <article>
                <Sparkles size={21} aria-hidden="true" />
                <h3>Respuestas verificables</h3>
                <p>Breidy muestra sus fuentes y te permite revisar la evidencia.</p>
              </article>
            </AnimatedContent>
          </div>
        </section>

        <section className="land-plans-preview" aria-labelledby="plans-preview-title">
          <div className="land-plans-preview__head">
            <span className="land-eyebrow">Planes simples, sin sorpresas</span>
            <h2 id="plans-preview-title">Empieza con lo esencial. Escala cuando estés listo.</h2>
            <p>Encuentra el espacio que necesita tu operación hoy.</p>
          </div>
          <div className="land-plans-preview__grid">
            {PLANS.map((plan) => (
              <article
                className={`land-plans-preview__card${plan.recommended ? ' land-plans-preview__card--recommended' : ''}`}
                key={plan.slug}
              >
                {plan.recommended && <span className="land-plans-preview__badge">Recomendado</span>}
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
                <div className="land-plans-preview__price">
                  <strong>{formatMonthlyPrice(plan)}</strong>
                  <span>/ mes</span>
                </div>
                <ul>
                  {plan.features.slice(0, 3).map((feature) => (
                    <li key={feature}><Check size={15} aria-hidden="true" />{feature}</li>
                  ))}
                </ul>
                <Link className="land-plans-preview__link" to={`/planes?plan=${plan.slug}`}>
                  Ver plan <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
          <div className="land-plans-preview__footer">
            <p>Todos los planes incluyen 14 días de prueba, sin tarjeta ni compromiso.</p>
            <Link className="btn btn--primary" to="/planes">Comparar todos los planes <ArrowRight size={16} /></Link>
          </div>
        </section>
      </main>
      <LandingFooter />
      <DetailDialog open={Boolean(dialogItem)} item={dialogItem} onClose={() => setDialogItem(null)} />
    </div>
  );
}

