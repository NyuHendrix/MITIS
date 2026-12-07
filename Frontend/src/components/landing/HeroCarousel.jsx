/**
 * @module src/components/landing/HeroCarousel
 * @responsibility Hero rotativo con autoavance, controles, teclado y accesibilidad.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_SLIDES } from '../../data/landingData.js';
import FlexCarousel from '../FlexCarousel.jsx';
import breidyImage from '../../img/landing slide/Breidy2.jpeg';
import invoiceImage from '../../img/landing slide/facturas.jpeg';
import marginImage from '../../img/landing slide/margenReal.jpeg';
import reportsImage from '../../img/landing slide/narradorReportes.jpeg';
import privacyImage from '../../img/landing slide/privacidadDatos.jpeg';
import pulseImage from '../../img/landing slide/pulsoSereno.jpeg';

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
        intro="fade"
        cardHeight={0.62}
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
