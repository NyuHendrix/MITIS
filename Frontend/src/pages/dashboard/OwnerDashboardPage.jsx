import { useCallback, useEffect, useState } from 'react';
import { ArrowUp, LoaderCircle, RefreshCw, Sparkles } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext.jsx';
import { agentsApi } from '../../api/agents.api.js';
import { metricsApi } from '../../api/metrics.api.js';

const currency = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 });
const number = new Intl.NumberFormat('es-CR');
const COLORS = ['#7A9E7E', '#6F95AE', '#C99A3F', '#9288B8', '#D17B62'];

function deltaLabel(value) {
  if (value == null) return 'Sin periodo anterior comparable';
  return `${value > 0 ? '+' : ''}${number.format(value)} % vs. mismo periodo anterior`;
}

export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [metricsError, setMetricsError] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [answerError, setAnswerError] = useState('');
  const [asking, setAsking] = useState(false);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setMetricsError('');
    try {
      const [summary, trend, channelShare] = await Promise.all([
        metricsApi.summary(),
        metricsApi.trend(),
        metricsApi.channelShare(),
      ]);
      setMetrics({ summary, trend, channelShare, demo: summary.demo || trend.demo || channelShare.demo });
    } catch (error) {
      setMetricsError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    loadMetrics();
    return () => document.documentElement.classList.remove('dark');
  }, [loadMetrics]);

  const askBreidy = async (event) => {
    event.preventDefault();
    const pregunta = question.trim();
    if (!pregunta || asking) return;
    setAsking(true);
    setAnswer('');
    setAnswerError('');
    try {
      const result = await agentsApi.run('breidy', { pregunta }, 'interpretar');
      setAnswer(result.ia?.respuesta
        || (result.ia?.estado === 'consentimiento_requerido'
          ? 'Autoriza Análisis con Breidy IA en el Centro de privacidad para que Kimi redacte respuestas.'
          : result.respuesta?.mensaje || JSON.stringify(result.respuesta || result)));
      setQuestion('');
    } catch (error) {
      setAnswerError(error.message);
    } finally {
      setAsking(false);
    }
  };

  const summary = metrics?.summary;
  const metricCards = [
    ['Ingresos del mes a hoy', summary ? currency.format(summary.totalSales) : '—', deltaLabel(summary?.deltas.totalSales)],
    ['Margen bruto', summary?.grossMargin == null ? '—' : `${number.format(summary.grossMargin)} %`, deltaLabel(summary?.deltas.grossMargin)],
    ['Ventas', summary ? number.format(summary.totalOrders || 0) : '—', `${currency.format(summary?.avgTicket || 0)} promedio por venta`],
    ['Producto principal', summary?.topProduct.name || 'Sin ventas', summary ? `${number.format(summary.topProduct.share)} % de ingresos` : 'Este mes'],
  ];

  return (
    <div>
      <div className="mitis-page-head">
        <div><p>Indicadores de tu organización · mes actual</p><h1>Buen día, {user?.fullName || user?.nombre || 'equipo'}</h1></div>
        <button className="mitis-button secondary" type="button" onClick={loadMetrics} disabled={loading}><RefreshCw size={15}/>{loading ? 'Actualizando…' : 'Actualizar'}</button>
      </div>
      {metricsError && <p role="alert">No se pudieron cargar las métricas: {metricsError}</p>}
      {metrics?.demo && <p role="status">Mostrando datos de demostración: la API no está disponible.</p>}
      {summary?.costCoverage?.missingCurrent > 0 && <p role="status">Hay ventas sin costo registrado; el margen no se puede calcular de forma completa.</p>}
      <section className="mitis-kpi-grid">
        {metricCards.map(([label, value, delta]) => <article className="mitis-kpi" key={label}><div className="mitis-kpi__head"><span>{label}</span></div><strong>{value}</strong><small>{delta}</small></article>)}
      </section>
      <section className="mitis-grid-2">
        <article className="mitis-card">
          <h2>Evolución de ingresos</h2><p className="mitis-card__sub">Últimos seis meses; el actual es a la fecha de hoy</p>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={metrics?.trend || []} margin={{top:12,right:8,bottom:0,left:-12}}>
              <defs><linearGradient id="ownerTrend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7FA383" stopOpacity=".5"/><stop offset="100%" stopColor="#7FA383" stopOpacity=".05"/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#294235"/>
              <XAxis dataKey="month" axisLine={false} tickLine={false}/>
              <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => number.format(value)}/>
              <Tooltip formatter={(value, name) => [name === 'ventas' ? currency.format(value) : `${value ?? '—'} %`, name === 'ventas' ? 'Ingresos' : 'Margen']}/>
              <Area type="monotone" dataKey="ventas" stroke="#7FA383" fill="url(#ownerTrend)"/>
            </AreaChart>
          </ResponsiveContainer>
        </article>
        <article className="mitis-card">
          <h2>Ventas por canal</h2><p className="mitis-card__sub">Participación del mes actual</p>
          {(metrics?.channelShare || []).map((channel, index) => <div className="mitis-flow" key={channel.name}><span className="mitis-flow__icon" style={{color:COLORS[index % COLORS.length]}}>{channel.name.slice(0,1)}</span><div><strong>{channel.name}</strong><small>{number.format(channel.value)} %</small></div></div>)}
          {!metrics?.channelShare?.length && <p>{loading ? 'Cargando canales…' : 'No hay ventas registradas por canal este mes.'}</p>}
        </article>
      </section>
      <section className="mitis-card" style={{marginTop:14}}>
        <h2><Sparkles size={18}/> Pregúntale a Breidy</h2>
        <p className="mitis-card__sub">Las respuestas usan los datos disponibles de tu organización.</p>
        <form className="mitis-ask" onSubmit={askBreidy}>
          <Sparkles size={15}/><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Pregunta por ventas, productos o márgenes…" aria-label="Pregunta para Breidy"/>
          <button type="submit" disabled={asking || !question.trim()} aria-label="Enviar pregunta">{asking ? <LoaderCircle className="agent-loading" size={17}/> : <ArrowUp size={17}/>}</button>
        </form>
        {answerError && <p role="alert">{answerError}</p>}
        {answer && <p aria-live="polite">{answer}</p>}
      </section>
    </div>
  );
}
