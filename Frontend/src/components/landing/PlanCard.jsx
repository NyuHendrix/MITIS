/**
 * @module src/components/landing/PlanCard
 * @responsibility Tarjeta de plan seleccionable con teclado y mouse.
 */
import { Check } from 'lucide-react';

export default function PlanCard({ plan, yearly, selected, onSelect }) {
  const price = yearly ? plan.priceYearly : plan.priceMonthly;
  const cadence = yearly ? 'año' : 'mes';
  const savings = yearly ? Math.round((1 - plan.priceYearly / (plan.priceMonthly * 12)) * 100) : null;

  return (
    <article
      className={`plan-card ${selected ? 'plan-card--selected' : ''} ${plan.recommended ? 'plan-card--recommended' : ''}`}
      role="radio"
      aria-checked={selected}
      tabIndex="0"
      onClick={() => onSelect(plan.slug)}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(plan.slug); } }}
    >
      {plan.recommended && <span className="plan-card__badge">Recomendado</span>}
      <h3>{plan.name}</h3>
      <p className="plan-card__desc">{plan.description}</p>
      <div className="plan-card__price">
        <span className="plan-card__currency">{plan.currency === 'USD' ? '$' : plan.currency}</span>
        <span className="plan-card__amount">{price}</span>
        <span className="plan-card__cadence">/{cadence}</span>
      </div>
      {yearly && savings > 0 && <span className="plan-card__savings">Ahorra {savings}% anual</span>}
      <ul className="plan-card__features">
        {plan.features.map((feature) => (
          <li key={feature}><Check size={16} /> {feature}</li>
        ))}
      </ul>
      <button
        type="button"
        className={`btn ${selected ? 'btn--primary' : 'btn--ghost'} plan-card__btn`}
        aria-pressed={selected}
        onClick={(event) => { event.stopPropagation(); onSelect(plan.slug); }}
      >
        {selected ? 'Plan seleccionado' : plan.cta}
      </button>
    </article>
  );
}
