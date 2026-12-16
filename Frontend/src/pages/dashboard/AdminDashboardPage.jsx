import { useCallback, useEffect, useState } from 'react';
import { FileText, LogOut, RefreshCw, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import MagicBento from '../../components/MagicBento.jsx';
import { adminApi } from '../../api/admin.api.js';

const numberFormat = new Intl.NumberFormat('es-CR');

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    setSummary(null);
    try {
      setSummary(await adminApi.summary());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const metrics = [
    ['Empresas registradas', summary ? numberFormat.format(summary.registeredCompanies) : '—', 'Con cuenta PYME o administradora', Users],
    ['Consultas a Breidy', summary ? numberFormat.format(summary.breidyCalls) : '—', 'Ejecuciones registradas', Sparkles],
    ['Cargas CSV', summary ? numberFormat.format(summary.csvLoads) : '—', 'Registros de importación', FileText],
    ['Automatizaciones activas', summary ? `${summary.activeAutomations} / ${summary.totalAutomations}` : '—', 'Activas / configuradas', RefreshCw]
  ];

  const items = [
    {
      id: 'overview',
      cardClassName: 'mitis-admin-bento__overview',
      colSpan: 4,
      content: (
        <>
          <section className="mitis-admin-hero">
            <div>
              <p>Panel de control</p>
              <h1>Administración y salud</h1>
              <p>Indicadores basados en registros reales, sin empresas de demostración.</p>
            </div>
            <img src="/src/img/chatBot.jpeg" alt="Breidy" />
          </section>
          <div className="mitis-page-head">
            <div>
              <p>{user?.fullName || user?.email || 'Administración'}</p>
              <h2>Resumen operativo</h2>
              {error && <p role="alert">No se pudieron cargar las métricas: {error}</p>}
            </div>
            <div className="mitis-actions">
              <button className="mitis-button secondary" onClick={loadSummary} disabled={loading}>
                <RefreshCw size={15} />
                {loading ? 'Actualizando…' : 'Actualizar métricas'}
              </button>
              <button
                type="button"
                className="mitis-button secondary"
                onClick={async () => {
                  setLoggingOut(true);
                  try {
                    await logout();
                  } finally {
                    setLoggingOut(false);
                  }
                }}
                disabled={loggingOut}
              >
                <LogOut size={15} />
                {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
              </button>
            </div>
          </div>
        </>
      )
    },
    ...metrics.map(([label, value, description, Icon]) => ({
      id: label,
      cardClassName: 'mitis-admin-bento__metric',
      content: (
        <article className="mitis-kpi">
          <div className="mitis-kpi__head">
            <span>{label}</span>
            <span><Icon size={16} /></span>
          </div>
          <strong>{value}</strong>
          <small>{description}</small>
        </article>
      )
    }))
  ];

  return (
    <MagicBento
      className="mitis-admin-bento"
      items={items}
      columns={4}
      rowHeight={160}
      gap={14}
      radius={20}
      theme="light"
      glowColor="#7FA383"
      textAutoHide={false}
      style={{
        gridAutoRows: 'minmax(160px, auto)',
        '--mb-surface': 'var(--dash-paper)',
        '--mb-edge': 'var(--dash-border)',
        '--mb-highlight': 'rgba(255, 255, 255, 0.72)',
        '--mb-shadow': '0 12px 30px rgba(28, 49, 37, 0.08)',
        '--mb-tile': 'var(--dash-paper)',
        '--mb-tile-edge': 'var(--dash-border)',
        '--mb-tile-highlight': 'rgba(255, 255, 255, 0.72)',
        '--mb-tile-shadow': '0 3px 8px rgba(28, 49, 37, 0.08)',
        '--mb-well': 'var(--dash-bg)',
        '--mb-well-edge': 'var(--dash-border)',
        '--mb-ink': 'var(--dash-ink)',
        '--mb-muted': 'var(--dash-secondary)',
        '--mb-line': 'var(--dash-border)',
        '--mb-glow-alpha': 0.5
      }}
    />
  );
}
