/**
 * @module src/pages/public/PlansPage
 * @responsibility Selección de plan con persistencia en URL y flujo a registro.
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PlanCard from '../../components/landing/PlanCard.jsx';
import PixelCard from '../../components/PixelCard.jsx';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';
import { PLANS, FAQ_ITEMS } from '../../data/landingData.js';

export default function PlansPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [yearly, setYearly] = useState(searchParams.get('ciclo') === 'anual');
  const [selectedPlan, setSelectedPlan] = useState(searchParams.get('plan') || '');

  const selectPlan = (slug) => {
    setSelectedPlan(slug);
    const next = new URLSearchParams(searchParams);
    next.set('plan', slug);
    setSearchParams(next, { replace: true });
  };

  const toggleCycle = () => {
    const nextYearly = !yearly;
    setYearly(nextYearly);
    const next = new URLSearchParams(searchParams);
    if (nextYearly) next.set('ciclo', 'anual');
    else next.delete('ciclo');
    setSearchParams(next, { replace: true });
  };

  const continueToRegister = () => {
    if (!selectedPlan) return;
    // Conserva el destino previo si existe; por defecto redirige al panel tras registro.
    navigate('/registro', { state: { plan: selectedPlan, cycle: yearly ? 'anual' : 'mensual', from: '/' } });
  };

  return (
    <div className="land-page">
      <LandingHeader />
      <main id="main-content" className="land-container">
        <section className="land-hero land-hero--small" aria-labelledby="plans-title">
          <span className="land-hero__eyebrow">Planes</span>
          <h1 id="plans-title">Elige tu ritmo</h1>
          <p>Comienza con 14 días gratis. Cambia o cancela cuando quieras.</p>
        </section>

        <section className="plans-cycle" aria-label="Ciclo de facturación">
          <button
            type="button"
            className={!yearly ? 'active' : ''}
            onClick={() => yearly && toggleCycle()}
            aria-pressed={!yearly}
          >
            Mensual
          </button>
          <button
            type="button"
            className={yearly ? 'active' : ''}
            onClick={() => !yearly && toggleCycle()}
            aria-pressed={yearly}
          >
            Anual <span className="plans-cycle__save">Ahorra</span>
          </button>
        </section>

        <section className="plans-grid" role="radiogroup" aria-label="Seleccionar plan">
          {PLANS.map((plan) => (
            <PixelCard
              key={plan.slug}
              className="plan-card-pixels"
              theme="light"
              colors={['#345d40', '#7fa383', '#d9e3da']}
              glowColor="#7fa383"
              gap={9}
              speed={28}
              pixelSize={2}
              origin="pointer"
              revealDuration={800}
              trigger="hover"
              intro={false}
              noFocus
              style={{ width: '100%', height: '100%', minHeight: 450 }}
            >
              <PlanCard
                plan={plan}
                yearly={yearly}
                selected={selectedPlan === plan.slug}
                onSelect={selectPlan}
              />
            </PixelCard>
          ))}
        </section>

        <section className="plans-actions" aria-label="Continuar suscripción">
          <button
            type="button"
            className="btn btn--primary plans-actions__btn"
            disabled={!selectedPlan}
            onClick={continueToRegister}
            aria-describedby={selectedPlan ? undefined : 'plans-hint'}
          >
            {selectedPlan ? 'Continuar con el plan seleccionado' : 'Selecciona un plan para continuar'}
            <ArrowRight size={18} />
          </button>
          <p id="plans-hint" className="sr-only">Debes seleccionar un plan antes de continuar.</p>
        </section>

        <section className="plans-faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Preguntas frecuentes</h2>
          <div className="plans-faq__list">
            {FAQ_ITEMS.map((item, i) => (
              <details key={i} className="plans-faq__item">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
          <p className="plans-legal">
            Al suscribirte aceptas los <Link to="/terminos">Términos</Link> y la <Link to="/privacidad">Política de Privacidad</Link>.
            Los pagos de prueba se realizan desde <Link to="/checkout">Checkout</Link>.
          </p>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
