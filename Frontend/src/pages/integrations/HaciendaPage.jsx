import { useState } from 'react';
import { Activity, ArrowLeftRight, BookOpen, Building2, FileCheck2, Search } from 'lucide-react';
import { integrationsApi } from '../../api/integrations.api.js';
import GlassIcons from '../../components/GlassIcons.jsx';
import CurrencyWorkbench from './CurrencyWorkbench.jsx';

function fechaISO(date) {
  return date.toISOString().slice(0, 10);
}

const hoy = new Date();
const haceSieteDias = new Date(hoy);
haceSieteDias.setDate(hoy.getDate() - 7);

const operations = [
  {
    id: 'contribuyente',
    title: 'Contribuyente',
    description: 'Identificación, régimen, situación tributaria y actividades.',
    endpoint: '/fe/ae?identificacion=…',
    icon: Building2,
    fields: [{
      name: 'identificacion',
      label: 'Identificación',
      placeholder: 'Ej. 3-101-123456',
      pattern: '[0-9-]{9,14}',
      maxLength: 14,
      required: true,
    }],
    run: (values) => integrationsApi.taxpayer(values.identificacion),
  },
  {
    id: 'dolar',
    title: 'Dólar',
    description: 'Tipo de cambio actual de compra y venta.',
    endpoint: '/indicadores/tc/dolar',
    icon: ArrowLeftRight,
    fields: [],
    run: () => integrationsApi.dollarRate(),
  },
  {
    id: 'historico',
    title: 'Histórico dólar',
    description: 'Tipo de cambio diario entre dos fechas.',
    endpoint: '/indicadores/tc/dolar/historico',
    icon: Activity,
    fields: [
      { name: 'desde', label: 'Desde', type: 'date', required: true },
      { name: 'hasta', label: 'Hasta', type: 'date', required: true },
    ],
    run: (values) => integrationsApi.dollarHistory(values.desde, values.hasta),
  },
  {
    id: 'euro',
    title: 'Euro',
    description: 'Tipo de cambio del euro en dólares y colones.',
    endpoint: '/indicadores/tc/euro',
    icon: ArrowLeftRight,
    fields: [],
    run: () => integrationsApi.euroRate(),
  },
  {
    id: 'exoneracion',
    title: 'Exoneración',
    description: 'Consulta una autorización de exoneración.',
    endpoint: '/fe/ex?autorizacion=…',
    icon: FileCheck2,
    fields: [{
      name: 'autorizacion',
      label: 'Número de autorización',
      placeholder: 'AL-00460853-20',
      pattern: 'AL-[0-9]{8}-[0-9]{2}',
      maxLength: 14,
      required: true,
    }],
    run: (values) => integrationsApi.exemption(values.autorizacion),
  },
  {
    id: 'cabys',
    title: 'Catálogo CABYS',
    description: 'Busca bienes o servicios por descripción o código.',
    endpoint: '/fe/cabys',
    icon: BookOpen,
    fields: [],
    run: (values) => integrationsApi.cabys(
      values.cabysModo === 'codigo'
        ? { codigo: values.codigo }
        : { q: values.q, top: Number(values.top || 5) }
    ),
  },
];

export default function HaciendaPage() {
  const [section, setSection] = useState('currency');

  return (
    <div className="hacienda-page">
      <div className="mitis-page-head currency-page-head">
        <div>
          <p>Integraciones · Finanzas globales</p>
          <h1>Centro financiero</h1>
        </div>
        <nav className="currency-section-tabs" aria-label="Secciones financieras">
          <button
            type="button"
            className={section === 'currency' ? 'active' : ''}
            aria-pressed={section === 'currency'}
            onClick={() => setSection('currency')}
          >
            Divisas
          </button>
          <button
            type="button"
            className={section === 'hacienda' ? 'active' : ''}
            aria-pressed={section === 'hacienda'}
            onClick={() => setSection('hacienda')}
          >
            Consultas Hacienda
          </button>
        </nav>
      </div>
      {section === 'currency' ? <CurrencyWorkbench /> : <HaciendaConsultations />}
    </div>
  );
}

function HaciendaConsultations() {
  const [activeId, setActiveId] = useState(operations[0].id);
  const [cabysModo, setCabysModo] = useState('q');
  const [inputs, setInputs] = useState({
    desde: fechaISO(haceSieteDias),
    hasta: fechaISO(hoy),
    top: '5',
  });
  const [loadingId, setLoadingId] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const activeOperation = operations.find(({ id }) => id === activeId);
  const fields = activeId === 'cabys'
    ? [{
      name: cabysModo,
      label: cabysModo === 'codigo' ? 'Código CABYS' : 'Descripción',
      placeholder: cabysModo === 'codigo' ? '2132100000100' : 'Ej. jugo de tomate',
      pattern: cabysModo === 'codigo' ? '[0-9]{13}' : undefined,
      maxLength: cabysModo === 'codigo' ? 13 : 150,
      required: true,
    }]
    : activeOperation.fields;

  function updateInput(name, value) {
    setInputs((previous) => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setLoadingId(activeId);
    setResult(null);
    setError('');
    try {
      const data = await activeOperation.run({ ...inputs, cabysModo });
      setResult({ operationId: activeId, data });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo completar la consulta.');
    } finally {
      setLoadingId(null);
    }
  }

  const Icon = activeOperation.icon;

  return (
    <div className="hacienda-page">
      <div className="mitis-page-head">
        <div>
          <p>Integraciones · Ministerio de Hacienda</p>
          <h1>Consultas de Hacienda</h1>
        </div>
      </div>

      <section className="mitis-card hacienda-intro">
        <div className="hacienda-intro__icon"><Search size={20} /></div>
        <div>
          <h2>Herramientas de consulta</h2>
          <p className="mitis-card__sub">
            Prueba los servicios públicos de Hacienda. Las consultas se realizan desde el servidor
            de MITIS y muestran la respuesta original del servicio.
          </p>
        </div>
      </section>

      <div className="hacienda-layout">
        <section className="mitis-card hacienda-service-picker" aria-label="Servicios de Hacienda">
          <h2>¿Qué deseas consultar?</h2>
          <p className="mitis-card__sub">Elige un servicio para empezar.</p>
          <div className="hacienda-service-picker__icons" role="group" aria-label="Servicios disponibles">
            <GlassIcons
              items={operations.map((operation, index) => {
                const ServiceIcon = operation.icon;
                return {
                  id: operation.id,
                  label: operation.title,
                  icon: <ServiceIcon size={22} strokeWidth={1.8} />,
                  color: ['blue', 'green', 'purple', 'orange', 'red', 'teal'][index],
                  pressed: operation.id === activeId,
                  onClick: () => {
                    setActiveId(operation.id);
                    setError('');
                  }
                };
              })}
              size={70}
              gap={30}
              columns={3}
              labels="always"
              theme="light"
              plate="tilt"
              tilt={18}
              spread={0.28}
              hover="lift"
              intro={false}
              tint="#ffffff"
              tintOpacity={0.28}
            />
          </div>
        </section>

        <section className="mitis-card hacienda-console">
          <div className="hacienda-console__heading">
            <span className="hacienda-console__icon"><Icon size={19} /></span>
            <div>
              <h2>{activeOperation.title}</h2>
              <p className="mitis-card__sub">{activeOperation.description}</p>
            </div>
          </div>
          <code className="hacienda-endpoint">GET https://api.hacienda.go.cr{activeOperation.endpoint}</code>

          <form onSubmit={submit}>
            {activeId === 'cabys' && (
              <div className="hacienda-field">
                <label htmlFor="cabysModo">Buscar por</label>
                <select
                  id="cabysModo"
                  className="mitis-input"
                  value={cabysModo}
                  onChange={(event) => setCabysModo(event.target.value)}
                >
                  <option value="q">Descripción</option>
                  <option value="codigo">Código CABYS</option>
                </select>
              </div>
            )}

            {fields.map((field) => (
              <div className="hacienda-field" key={field.name}>
                <label htmlFor={`hacienda-${field.name}`}>{field.label}</label>
                <input
                  className="mitis-input"
                  id={`hacienda-${field.name}`}
                  name={field.name}
                  type={field.type || 'text'}
                  placeholder={field.placeholder}
                  pattern={field.pattern}
                  maxLength={field.maxLength}
                  value={inputs[field.name] || ''}
                  onChange={(event) => updateInput(field.name, event.target.value)}
                  required={field.required}
                />
              </div>
            ))}

            {activeId === 'cabys' && cabysModo === 'q' && (
              <div className="hacienda-field">
                <label htmlFor="hacienda-top">Cantidad máxima de resultados</label>
                <input
                  className="mitis-input"
                  id="hacienda-top"
                  type="number"
                  min="1"
                  max="20"
                  value={inputs.top}
                  onChange={(event) => updateInput('top', event.target.value)}
                />
              </div>
            )}

            {fields.length === 0 && activeId !== 'cabys' && (
              <p className="hacienda-no-params">Este servicio no requiere parámetros.</p>
            )}
            <button className="mitis-button primary hacienda-submit" type="submit" disabled={loadingId !== null}>
              <Search size={15} />
              {loadingId === activeId ? 'Consultando…' : 'Consultar servicio'}
            </button>
          </form>

          {error && <p className="hacienda-error" role="alert">{error}</p>}
          {result?.operationId === activeId && (
            <section className="hacienda-result" aria-live="polite">
              <h3>Respuesta de Hacienda</h3>
              <pre>{JSON.stringify(result.data, null, 2)}</pre>
            </section>
          )}
        </section>
      </div>
    </div>
  );
}
