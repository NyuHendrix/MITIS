import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  CalendarDays,
  FileText,
  Package,
  RefreshCw,
  ShoppingBag,
  WalletCards
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { metricsApi } from '../../api/metrics.api.js';
import SalesTrendChart from '../../components/charts/SalesTrendChart.jsx';
import ChannelShareChart from '../../components/charts/ChannelShareChart.jsx';
import { formatCRC, formatPct } from '../../utils/formatters.js';

const EMPTY = '—';
const CHANNEL_COLORS = ['#4f765b', '#709bb4', '#d2a13c', '#9d8dbb'];

function Change({ value, points = false }) {
  if (typeof value !== 'number') return <span className="pyme-change is-neutral">Sin comparación disponible</span>;
  const positive = value >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`pyme-change ${positive ? 'is-positive' : 'is-negative'}`}>
      <Icon size={13} aria-hidden="true" />
      {Math.abs(value).toFixed(1).replace('.', ',')} {points ? 'pts' : '%'} vs. mes anterior
    </span>
  );
}

function MetricCard({ className = '', icon: Icon, label, value, detail, delta, deltaInPoints = false }) {
  return (
    <article className={`pyme-metric ${className}`}>
      <div className="pyme-metric__top">
        <span>{label}</span>
        <Icon size={17} aria-hidden="true" />
      </div>
      <strong className="pyme-metric__value">{value}</strong>
      {delta !== undefined ? <Change value={delta} points={deltaInPoints} /> : <p>{detail}</p>}
    </article>
  );
}

export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState({ summary: null, trend: [], channels: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setData({ summary: null, trend: [], channels: [] });
    try {
      const [summary, trend, channels] = await Promise.all([
        metricsApi.summary(),
        metricsApi.trend(),
        metricsApi.channelShare()
      ]);
      setData({
        summary,
        trend,
        channels: channels.map((channel, index) => ({
          ...channel,
          color: CHANNEL_COLORS[index % CHANNEL_COLORS.length]
        }))
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const { summary, trend, channels } = data;
  const hasSales = trend.some((item) => Number(item.ventas) > 0);
  const name = user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'equipo';
  const missingCosts = Number(summary?.costCoverage?.missingCurrent || 0);
  const month = new Intl.DateTimeFormat('es-CR', { month: 'long' }).format(new Date());

  return (
    <div className="pyme-dashboard">
      <header className="pyme-dashboard__header">
        <div>
          <p>Así va tu negocio hoy.</p>
          <h1>Hola, {name}</h1>
          {user?.organization && <span className="pyme-dashboard__organization">{user.organization}</span>}
        </div>
        <div className="pyme-dashboard__actions">
          <div className="pyme-dashboard__period">
            <CalendarDays size={16} aria-hidden="true" />
            <span>Este mes · {month}</span>
          </div>
          <button className="pyme-refresh" type="button" onClick={load} disabled={loading} aria-label="Actualizar panel">
            <RefreshCw size={15} className={loading ? 'currency-spin' : ''} />
            {loading ? 'Actualizando' : 'Actualizar'}
          </button>
        </div>
      </header>

      {error && <p className="mitis-dashboard-message" role="alert">No pudimos cargar el resumen: {error}</p>}
      <div className="pyme-dashboard__layout">
        <div className="pyme-dashboard__primary">
          <section className="pyme-metrics" aria-label="Indicadores clave">
            <MetricCard
              className="pyme-metric--sales"
              icon={WalletCards}
              label="Ventas del mes"
              value={summary ? formatCRC(summary.totalSales) : EMPTY}
              delta={summary?.deltas?.totalSales}
            />
            <MetricCard
              className="pyme-metric--margin"
              icon={BarChart3}
              label="Margen promedio"
              value={summary?.grossMargin == null ? EMPTY : formatPct(summary.grossMargin)}
              detail="Margen bruto del periodo"
              delta={summary?.deltas?.grossMargin}
              deltaInPoints
            />
            <MetricCard
              className="pyme-metric--ticket"
              icon={ShoppingBag}
              label="Ticket promedio"
              value={summary ? formatCRC(summary.avgTicket) : EMPTY}
              detail="Por venta registrada"
              delta={summary?.deltas?.avgTicket}
            />
            <MetricCard
              className="pyme-metric--product"
              icon={Package}
              label="Producto estrella"
              value={summary?.topProduct?.name || 'Aún sin datos'}
              detail={summary?.topProduct?.name ? `${formatPct(summary.topProduct.share)} de las ventas` : 'Registra ventas para identificarlo.'}
            />
          </section>

          {missingCosts > 0 && (
            <Link className="pyme-cost-alert" to="/agentes/analista-margen">
              <span><strong>{missingCosts}</strong> ventas requieren completar sus costos</span>
              <span>Revisar <ArrowRight size={14} aria-hidden="true" /></span>
            </Link>
          )}

          {!loading && !error && !hasSales && (
            <section className="pyme-start">
              <FileText size={20} aria-hidden="true" />
              <div>
                <strong>Empieza por registrar tus ventas</strong>
                <p>Sube un CSV para activar tus indicadores, gráficos y recomendaciones.</p>
              </div>
              <Link to="/ventas/cargar">Cargar ventas <ArrowRight size={15} aria-hidden="true" /></Link>
            </section>
          )}

          <section className="pyme-main-grid" aria-label="Análisis de ventas">
            <article className="pyme-panel pyme-panel--trend">
              <div className="pyme-panel__heading">
                <div><span>Rendimiento</span><h2>Evolución de ventas</h2></div>
                <small>Últimos 6 meses</small>
              </div>
              {hasSales ? <SalesTrendChart data={trend} /> : <div className="pyme-no-data">Aquí verás la evolución de tus ventas.</div>}
            </article>
            <article className="pyme-panel pyme-panel--channels">
              <div className="pyme-panel__heading">
                <div><span>Origen</span><h2>Canales de venta</h2></div>
              </div>
              {channels.some((item) => item.value > 0)
                ? <ChannelShareChart data={channels} />
                : <div className="pyme-no-data">Tus canales aparecerán aquí al registrar ventas.</div>}
            </article>
          </section>
        </div>

        <aside className="pyme-dashboard__aside">
          <section className="pyme-side-card pyme-side-card--breidy">
            <span className="pyme-side-card__icon"><Bot size={19} aria-hidden="true" /></span>
            <div className="pyme-side-card__heading">
              <h2>Pregúntale a Breidy</h2>
              <p>Tu asistente comercial y fiscal</p>
            </div>
            <p className="pyme-side-card__copy">Aclara tus dudas y convierte los datos del negocio en decisiones.</p>
            <Link className="pyme-side-card__link" to="/breidy">Conversar con Breidy <ArrowRight size={15} aria-hidden="true" /></Link>
          </section>

          <section className="pyme-side-card pyme-side-card--report">
            <span className="pyme-side-card__icon"><FileText size={18} aria-hidden="true" /></span>
            <div className="pyme-side-card__heading">
              <h2>Resumen para tu contador</h2>
              <p>Ventas y comprobantes del periodo, listos para revisar.</p>
            </div>
            <Link className="pyme-report-button" to="/reportes">Ver reportes <ArrowRight size={15} aria-hidden="true" /></Link>
          </section>
        </aside>
      </div>

    </div>
  );
}
