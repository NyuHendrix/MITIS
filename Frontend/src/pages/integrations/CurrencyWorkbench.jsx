import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Calculator as CalculatorIcon,
  CircleDollarSign,
  Clock3,
  RefreshCw,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { integrationsApi } from '../../api/integrations.api.js';
import { calculate, convertCurrencyAmount } from '../../utils/currency.js';

const currencyNames = new Intl.DisplayNames(['es-CR'], { type: 'currency' });

function currencyLabel(code) {
  try {
    return `${currencyNames.of(code)} (${code})`;
  } catch {
    return code;
  }
}

function formatCurrency(value, code) {
  if (!Number.isFinite(value) || !code) return '—';
  try {
    return new Intl.NumberFormat('es-CR', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return `${value.toLocaleString('es-CR', { maximumFractionDigits: 2 })} ${code}`;
  }
}

function formatUpdateTime(value) {
  const timestamp = Date.parse(value || '');
  if (!Number.isFinite(timestamp)) return 'Fecha de actualización no disponible';
  return new Intl.DateTimeFormat('es-CR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC'
  }).format(timestamp);
}

export default function CurrencyWorkbench() {
  const [tool, setTool] = useState('convert');
  const [rateData, setRateData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rateError, setRateError] = useState('');
  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('CRC');
  const [leftValue, setLeftValue] = useState('125000');
  const [rightValue, setRightValue] = useState('8');
  const [operator, setOperator] = useState('/');
  const [calculation, setCalculation] = useState(null);
  const [calculationError, setCalculationError] = useState('');

  const loadRates = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setRateError('');
    try {
      const response = await integrationsApi.currencyRates('USD', forceRefresh);
      if (!response?.rates || response.baseCode !== 'USD') {
        throw new Error('El servicio de divisas devolvió cotizaciones incompletas.');
      }
      setRateData(response);
    } catch (error) {
      setRateData((current) => current ? { ...current, stale: true } : current);
      setRateError(error.message || 'No se pudieron cargar las cotizaciones.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRates();
  }, [loadRates]);

  const currencyCodes = useMemo(
    () => Object.keys(rateData?.rates || {}).sort((a, b) => currencyLabel(a).localeCompare(currencyLabel(b), 'es')),
    [rateData]
  );
  const converted = convertCurrencyAmount(amount, from, to, rateData?.rates);
  const oneUnitRate = convertCurrencyAmount(1, from, to, rateData?.rates);

  function swapCurrencies() {
    setFrom(to);
    setTo(from);
  }

  function runCalculation(event) {
    event.preventDefault();
    setCalculationError('');
    try {
      setCalculation(calculate(leftValue, operator, rightValue));
    } catch (error) {
      setCalculation(null);
      setCalculationError(error.message);
    }
  }

  return (
    <div className="currency-workbench">
      <section className="currency-hero">
        <div className="currency-hero__copy">
          <span className="currency-eyebrow"><Sparkles size={14} /> MITIS · CAMBIO GLOBAL</span>
          <h2>Tu dinero, en cualquier moneda.</h2>
          <p>Convierte al instante entre más de 160 monedas y calcula operaciones con precisión.</p>
        </div>
        <div className="currency-hero__art" aria-hidden="true">
          <span className="currency-hero__orbit currency-hero__orbit--one" />
          <span className="currency-hero__orbit currency-hero__orbit--two" />
          <CircleDollarSign size={62} strokeWidth={1.2} />
          <span className="currency-hero__coin currency-hero__coin--one">€</span>
          <span className="currency-hero__coin currency-hero__coin--two">¥</span>
        </div>
        <div className="currency-hero__stats">
          <span><strong>{currencyCodes.length || '—'}</strong><small>monedas disponibles</small></span>
          <span><strong>USD</strong><small>base de referencia</small></span>
        </div>
      </section>

      <div className="currency-tool-tabs" role="tablist" aria-label="Herramientas financieras">
        <button
          type="button"
          role="tab"
          aria-selected={tool === 'convert'}
          className={tool === 'convert' ? 'active' : ''}
          onClick={() => setTool('convert')}
        >
          <ArrowDownUp size={16} /> Convertidor universal
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tool === 'calculate'}
          className={tool === 'calculate' ? 'active' : ''}
          onClick={() => setTool('calculate')}
        >
          <CalculatorIcon size={16} /> Calculadora
        </button>
      </div>

      {tool === 'convert' ? (
        <section className="mitis-card currency-card" role="tabpanel" aria-label="Convertidor universal de divisas">
          <header className="currency-card__header">
            <div>
              <span className="currency-card__kicker">CONVERSIÓN EN VIVO</span>
              <h3>Calcula tu conversión</h3>
            </div>
            <button
              type="button"
              className="currency-refresh"
              onClick={() => loadRates(true)}
              disabled={loading}
              aria-label="Actualizar cotizaciones"
              title="Actualizar cotizaciones"
            >
              <RefreshCw size={17} className={loading ? 'currency-spin' : ''} />
            </button>
          </header>

          <div className="currency-converter">
            <label className="currency-field">
              <span>Tengo</span>
              <input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-label="Monto a convertir"
              />
              <select value={from} onChange={(event) => setFrom(event.target.value)} aria-label="Moneda de origen">
                {(currencyCodes.length ? currencyCodes : ['USD', 'CRC']).map((code) => (
                  <option key={code} value={code}>{currencyLabel(code)}</option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="currency-swap"
              onClick={swapCurrencies}
              aria-label="Intercambiar monedas"
              title="Intercambiar monedas"
            >
              <ArrowDownUp size={18} />
            </button>

            <div className="currency-field currency-field--result">
              <span>Recibo</span>
              <strong>{formatCurrency(converted, to)}</strong>
              <select value={to} onChange={(event) => setTo(event.target.value)} aria-label="Moneda de destino">
                {(currencyCodes.length ? currencyCodes : ['USD', 'CRC']).map((code) => (
                  <option key={code} value={code}>{currencyLabel(code)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="currency-conversion-note" aria-live="polite">
            <TrendingUp size={17} />
            <span>
              {oneUnitRate === null
                ? 'Esperando cotizaciones para calcular el cambio.'
                : `1 ${from} = ${formatCurrency(oneUnitRate, to)}`}
            </span>
          </div>

          {loading && <p className="currency-status" role="status">Actualizando cotizaciones seguras…</p>}
          {rateError && (
            <div className="currency-error" role="alert">
              <span>{rateError}</span>
              <button type="button" onClick={() => loadRates(true)}>Reintentar</button>
            </div>
          )}
          {rateData && (
            <footer className="currency-source">
              <span><Clock3 size={14} /> Cotización del {formatUpdateTime(rateData.updatedAt)} UTC</span>
              <span className={rateData.stale ? 'currency-source__stale' : ''}>
                {rateData.stale ? 'Último dato disponible' : `Fuente: ${rateData.source}`}
              </span>
            </footer>
          )}
          <p className="currency-disclaimer">
            Cotización global indicativa, no es un tipo de cambio oficial de Hacienda ni del BCCR.
          </p>
        </section>
      ) : (
        <section className="mitis-card currency-card currency-calculator" role="tabpanel" aria-label="Calculadora">
          <header className="currency-card__header">
            <div>
              <span className="currency-card__kicker">OPERACIONES RÁPIDAS</span>
              <h3>Calculadora financiera</h3>
            </div>
            <span className="currency-calculator__badge"><CalculatorIcon size={16} /> Precisión decimal</span>
          </header>
          <form onSubmit={runCalculation}>
            <label className="currency-field">
              <span>Primer valor</span>
              <input type="number" step="any" value={leftValue} onChange={(event) => setLeftValue(event.target.value)} required />
            </label>
            <div className="currency-operators" role="group" aria-label="Operación">
              {[
                ['+', 'Sumar'],
                ['-', 'Restar'],
                ['*', 'Multiplicar'],
                ['/', 'Dividir']
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={operator === value ? 'active' : ''}
                  aria-label={label}
                  aria-pressed={operator === value}
                  onClick={() => setOperator(value)}
                >
                  {value === '*' ? '×' : value === '/' ? '÷' : value}
                </button>
              ))}
            </div>
            <label className="currency-field">
              <span>Segundo valor</span>
              <input type="number" step="any" value={rightValue} onChange={(event) => setRightValue(event.target.value)} required />
            </label>
            <button className="mitis-button primary currency-calculate" type="submit">
              <CalculatorIcon size={16} /> Calcular resultado
            </button>
          </form>
          {calculationError && <p className="currency-error" role="alert">{calculationError}</p>}
          {calculation !== null && (
            <div className="currency-answer" aria-live="polite">
              <span>RESULTADO</span>
              <strong>{calculation.toLocaleString('es-CR', { maximumFractionDigits: 10 })}</strong>
              <small>{leftValue} {operator === '*' ? '×' : operator === '/' ? '÷' : operator} {rightValue}</small>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
