import { useState } from 'react';
import { FileJson, Upload } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function InvoiceReaderPage() {
  const [invoiceText, setInvoiceText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('El archivo JSON no debe superar 1 MB.');
      return;
    }
    try {
      setError('');
      setInvoiceText(await file.text());
    } catch {
      setError('No se pudo leer el archivo seleccionado.');
    }
  };

  const validateInvoice = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const parsed = JSON.parse(invoiceText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('El JSON debe contener un objeto de factura.');
      }
      const factura = parsed.factura || parsed;
      setResult(await agentsApi.run('lector_facturas', { factura }, 'validar'));
    } catch (requestError) {
      setError(requestError instanceof SyntaxError
        ? 'El contenido no es JSON válido.'
        : requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Validación aritmética de factura estructurada</p><h1>Lector de facturas</h1></div></div>
      <section className="mitis-card">
        <h2><FileJson size={18}/> Validar factura JSON</h2>
        <p className="mitis-card__sub">Este flujo valida una factura ya estructurada. No extrae XML/PDF, no realiza OCR y no registra comprobantes.</p>
        <label className="agent-upload agent-upload--small">
          <Upload size={22}/><strong>Seleccionar archivo JSON</strong><span>Máximo 1 MB</span>
          <input type="file" accept=".json,application/json" onChange={loadFile} />
        </label>
        <form onSubmit={validateInvoice}>
          <label>Factura JSON<textarea className="mitis-input" rows={12} value={invoiceText} onChange={(event) => setInvoiceText(event.target.value)} placeholder='{"emisor":"...","receptor":"...","numero":"...","fecha":"2026-12-01","moneda":"CRC","subtotal":100,"impuestos":13,"total":113,"lineas":[...]}' required /></label>
          <button className="mitis-button primary" type="submit" disabled={busy || !invoiceText.trim()}>{busy ? 'Validando…' : 'Validar factura'}</button>
        </form>
      </section>
      <AgentRunResult result={result} error={error} title="Resultado de validación" />
    </div>
  );
}
