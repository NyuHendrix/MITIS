/**
 * @module src/components/landing/HeroCarousel
 * @responsibility Hero rotativo con autoavance, controles, teclado y accesibilidad.
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_SLIDES } from '../../data/landingData.js';
import StrokeText from '../StrokeText.jsx';

const INTERVAL_MS = 7000;
const TRANSITION_MS = 500;

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const timer = useRef(null);
  const heroRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);

  const goTo = useCallback((nextIndex) => {
    setIndex((nextIndex + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (paused || reducedMotion) return undefined;
    timer.current = window.setInterval(next, INTERVAL_MS);
    return () => window.clearInterval(timer.current);
  }, [paused, reducedMotion, next]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowRight') { event.preventDefault(); next(); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); prev(); }
    };
    const onFocusIn = () => setPaused(true);
    const onFocusOut = (event) => {
      if (!heroRef.current?.contains(event.relatedTarget)) setPaused(false);
    };
    const el = heroRef.current;
    el?.addEventListener('keydown', onKey);
    el?.addEventListener('focusin', onFocusIn);
    el?.addEventListener('focusout', onFocusOut);
    return () => {
      el?.removeEventListener('keydown', onKey);
      el?.removeEventListener('focusin', onFocusIn);
      el?.removeEventListener('focusout', onFocusOut);
    };
  }, [next, prev]);

  const slide = HERO_SLIDES[index];

  return (
    <section
      ref={heroRef}
      className="hero-carousel"
      tabIndex="0"
      aria-roledescription="carrusel"
      aria-label="Destacados MITIS"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-carousel__slides" aria-live={paused ? 'polite' : 'off'}>
        {HERO_SLIDES.map((s, i) => (
          <div
            key={s.id}
            className={`hero-carousel__slide ${i === index ? 'hero-carousel__slide--active' : ''}`}
            aria-hidden={i !== index}
            style={{
              opacity: i === index ? 1 : 0,
              transition: `opacity ${reducedMotion ? '0ms' : `${TRANSITION_MS}ms`} ease`,
              zIndex: i === index ? 1 : 0
            }}
          >
            <img
              src={s.image}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              style={{ objectPosition: s.objectPosition }}
            />
            <div className="hero-carousel__veil" />
          </div>
        ))}
      </div>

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
      </div>

      <div className="hero-carousel__controls">
        <button
          type="button"
          className="hero-carousel__arrow"
          aria-label="Diapositiva anterior"
          onClick={prev}
        >
          <ChevronLeft size={24} />
        </button>
        <div className="hero-carousel__dots" role="tablist" aria-label="Seleccionar diapositiva">
          {HERO_SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Diapositiva ${i + 1} de ${HERO_SLIDES.length}: ${s.title}`}
              className={i === index ? 'active' : ''}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="hero-carousel__arrow"
          aria-label="Diapositiva siguiente"
          onClick={next}
        >
          <ChevronRight size={24} />
        </button>
      </div>

      <span className="sr-only" aria-live="polite">
        Diapositiva {index + 1} de {HERO_SLIDES.length}: {slide.title}
      </span>
    </section>
  );
}
