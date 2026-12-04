/**
 * @module src/components/landing/HeroCarousel
 * @responsibility Hero rotativo con autoavance, controles, teclado y accesibilidad.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_SLIDES } from '../../data/landingData.js';
import FlexCarousel from '../FlexCarousel.jsx';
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

  return (
    <section className="hero-carousel" aria-label="Destacados MITIS">
      <header className="hero-carousel__content">
        <span className="hero-carousel__eyebrow">Explora MITIS</span>
        <h1>Tu negocio, desde una nueva perspectiva</h1>
        <p>Desliza entre herramientas y descubre una forma más serena de trabajar.</p>
      </header>

      <FlexCarousel
        items={HERO_ITEMS}
        className="hero-carousel__visual"
        preset="liquid"
        intro="rise"
        cardHeight={0.54}
        gap={18}
        radius={16}
        fit="landscape"
        autoplay
        interval={5}
        captureWheel={false}
        onChange={setIndex}
      />

      <div className="hero-carousel__details">
        <p>{slide.description}</p>
        <Link className="btn btn--primary" to={slide.ctaLink}>{slide.cta}</Link>
      </div>
    </section>
  );
}
