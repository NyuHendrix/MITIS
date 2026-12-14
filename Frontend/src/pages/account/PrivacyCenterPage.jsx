import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { governanceApi } from '../../api/governance.api.js';

const EMPTY_CONSENTS = { ai_recommendations: false, monthly_report: false };

export default function PrivacyCenterPage() {
  const [consents, setConsents] = useState(EMPTY_CONSENTS);
  const [savedConsents, setSavedConsents] = useState(EMPTY_CONSENTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    governanceApi.consents.get()
      .then((value) => {
        if (!active) return;
        const preferences = { ...EMPTY_CONSENTS, ...value };
        setConsents(preferences);
        setSavedConsents(preferences);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const toggle = (field) => (event) => {
    setConsents((current) => ({ ...current, [field]: event.target.checked }));
    setNotice('');
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await governanceApi.consents.put(consents);
      const preferences = { ...EMPTY_CONSENTS, ...saved };
      setConsents(preferences);
      setSavedConsents(preferences);
      setNotice('Tus preferencias de privacidad se guardaron.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const changed = consents.ai_recommendations !== savedConsents.ai_recommendations
    || consents.monthly_report !== savedConsents.monthly_report;

  return (
    <div className="gov-page">
      <div className="mitis-page-head"><div><p>Privacidad</p><h1>Centro de privacidad</h1></div></div>
      <section className="mitis-grid-2">
        <form className="mitis-card" onSubmit={save}>
          <h2>Consentimientos</h2>
          <p className="mitis-card__sub">Puedes actualizar o retirar estos consentimientos en cualquier momento.</p>
          {error && <p role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          <div className="mitis-flow">
            <div><strong>Análisis con Breidy IA</strong><small>Permite enviar agregados de ventas a Kimi para redactar respuestas. No se envían identificadores, facturas ni documentos.</small></div>
            <input type="checkbox" checked={consents.ai_recommendations} onChange={toggle('ai_recommendations')} disabled={loading || saving} aria-label="Permitir análisis con Breidy IA"/>
          </div>
          <div className="mitis-flow">
            <div><strong>Informe mensual por correo</strong><small>Autoriza el envío de resúmenes mensuales de tu organización.</small></div>
            <input type="checkbox" checked={consents.monthly_report} onChange={toggle('monthly_report')} disabled={loading || saving} aria-label="Permitir informe mensual"/>
          </div>
          <button className="mitis-button primary" type="submit" disabled={loading || saving || !changed}>{saving ? 'Guardando…' : loading ? 'Cargando…' : 'Guardar preferencias'}</button>
        </form>
        <article className="mitis-card">
          <h2>Sello Ley 8968</h2><p className="mitis-card__sub">Control y transparencia de datos</p>
          <div className="mitis-breidy-recommend"><span style={{width:72,height:72,display:'grid',placeItems:'center',borderRadius:'50%',background:'var(--dash-sage-soft)',color:'var(--dash-primary)'}}><ShieldCheck size={28}/></span><div><strong>El consentimiento de IA es opcional</strong><p>Si no lo autorizas, MITIS conserva las respuestas deterministas disponibles sin enviar agregados a Kimi.</p></div></div>
        </article>
      </section>
    </div>
  );
}
