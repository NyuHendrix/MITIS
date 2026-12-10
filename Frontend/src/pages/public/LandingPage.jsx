/**
 * @module src/pages/public/LandingPage
 * @responsibility Portada premium con hero, estanterías y banda promocional.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Zap, Check } from 'lucide-react';
import HeroCarousel from '../../components/landing/HeroCarousel.jsx';
import ContentShelf from '../../components/landing/ContentShelf.jsx';
import DetailDialog from '../../components/landing/DetailDialog.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import AccordionGallery from '../../components/AccordionGallery.jsx';
import Topography from '../../components/Topography.jsx';
import { COLLECTIONS, PLANS, getItemsBySlugs } from '../../data/landingData.js';
import breidyImage from '../../img/chatBot.jpeg';
import invoiceImage from '../../img/screen-1.png';
import marginImage from '../../img/screen-2.png';
import reportsImage from '../../img/screen-3.png';
import privacyImage from '../../img/screen-4.png';

const GALLERY_ITEMS = [
  { image: breidyImage, label: 'Breidy · Asistente IA', alt: 'Asistente Breidy de MITIS' },
  { image: invoiceImage, label: 'Lector de facturas', alt: 'Módulo lector de facturas electrónicas' },
  { image: marginImage, label: 'Análisis de margen', alt: 'Módulo de análisis de margen' },
  { image: reportsImage, label: 'Narrador de reportes', alt: 'Módulo narrador de reportes' },
  { image: privacyImage, label: 'Protección de datos', alt: 'Módulo de cumplimiento y protección de datos' }
];

const formatMonthlyPrice = (plan) => new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: plan.currency,
  maximumFractionDigits: 0
}).format(plan.priceMonthly);

export default function LandingPage() {
  const [dialogItem, setDialogItem] = useState(null);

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

        <section className="land-gallery" aria-labelledby="gallery-title">
          <div className="land-gallery__head">
            <h2 id="gallery-title">Herramientas para operar con más calma</h2>
            <p>Explora algunas de las capacidades que reúnen tus datos, automatización y análisis.</p>
          </div>
          <div className="land-gallery__content">
            <AccordionGallery
              items={GALLERY_ITEMS}
              defaultIndex={0}
              accentColor="#c8e2d0"
              overlayColor="#15231c"
              height={380}
              gap={12}
              radius={18}
              expandRatio={0.48}
              className="land-gallery__accordion"
              ariaLabel="Galería visual de herramientas MITIS"
            />
          </div>
        </section>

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

        <section className="land-plans-preview" aria-labelledby="plans-preview-title">
          <div className="land-plans-preview__head">
            <span>Opciones para cada etapa</span>
            <h2 id="plans-preview-title">Elige la capacidad que necesita tu operación</h2>
            <p>Compara comprobantes, usuarios y herramientas en los planes MITIS.</p>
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
                  {plan.features.slice(0, 2).map((feature) => (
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
            <Link className="btn btn--primary" to="/planes">Comparar todos los planes <ArrowRight size={16} /></Link>
          </div>
        </section>
      </main>
      <LandingFooter />
      <DetailDialog open={Boolean(dialogItem)} item={dialogItem} onClose={() => setDialogItem(null)} />
    </div>
  );
}

