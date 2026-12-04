/**
 * @module src/components/landing/HeroCarousel
 * @responsibility Hero rotativo con autoavance, controles, teclado y accesibilidad.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_SLIDES } from '../../data/landingData.js';
import FlexCarousel from '../FlexCarousel.jsx';
import StrokeText from '../StrokeText.jsx';
import breidyImage from '../../img/chatBot.jpeg';
import invoiceImage from '../../img/screen-1.png';
import marginImage from '../../img/screen-2.png';
import reportsImage from '../../img/screen-3.png';
import privacyImage from '../../img/screen-4.png';
import pulseImage from '../../img/screen-5.png';

const HERO_IMAGES = {
  'breidy-asistente': breidyImage,
  'lector-facturas': invoiceImage,
  'analista-margen': marginImage,
  'narrador-reportes': reportsImage,
  'cumplimiento-ley8968': privacyImage,
  'pulso-sereno': pulseImage
};

const HERO_ITEMS = HERO_SLIDES.map((slide) => ({
  src: HERO_IMAGES[slide.slug],
  alt: slide.title,
  title: slide.title,
  subtitle: slide.subtitle
}));

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const slide = HERO_SLIDES[index];
  const image = HERO_IMAGES[slide.slug];

  return (
    <section
      className="hero-carousel"
      aria-label="Destacados MITIS"
      style={{ backgroundImage: `url("${image}")` }}
    >
      <FlexCarousel
        items={HERO_ITEMS}
        className="hero-carousel__visual"
        preset="liquid"
        intro="rise"
        cardHeight={0.42}
        gap={16}
        radius={18}
        fit="landscape"
        autoplay
        interval={7}
        captions={false}
        focusOnClick={false}
        captureWheel={false}
        onChange={setIndex}
      />
      <div className="hero-carousel__veil" aria-hidden="true" />

      <div className="hero-carousel__content">
        <span className="hero-carousel__eyebrow">{slide.subtitle}</span>
        <h1 className="hero-carousel__title">
          <StrokeText
            key={slide.id}
            text={slide.title}
            strokeColor="#c8e2d0"
            fillColor="#fff"
            fontSize={64}
            fontWeight={700}
            letterSpacing={-2}
            drawDuration={1.4}
            stagger={0.025}
          />
        </h1>
        <p>{slide.description}</p>
        <Link className="btn btn--primary" to={slide.ctaLink}>{slide.cta}</Link>
        <span className="hero-carousel__hint">Arrastra o usa las flechas para explorar</span>
      </div>
    </section>
  );
}
