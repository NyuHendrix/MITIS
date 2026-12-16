import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Download, FileSpreadsheet, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { uploadsApi } from '../../api/uploads.api.js';
import {
  DEFAULT_QUANTITY,
  getSalesColumnOptions,
  guessSalesMapping,
  parseCsvText,
  previewSalesRows,
  toCsvCell
} from '../../utils/csvSales.js';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_ROWS = 10000;
const REQUIRED_COLUMNS = [['producto', 'Producto o servicio']];
const MAPPING_FIELDS = [
  ['producto', 'Producto o servicio', 'Columna con el nombre del producto o servicio vendido.'],
  ['cantidad', 'Cantidad', `Entero mayor que cero. Si no la asignas, cada fila cuenta como ${DEFAULT_QUANTITY} unidad.`],
  ['total', 'Total de venta', 'Importe total de la venta, con impuestos.'],
  ['precioUnitario', 'Precio unitario', 'Solo se usa cuando no asignas una columna de total.'],
  ['fecha', 'Fecha (opcional)', 'Si falta o está vacía, se usará la fecha de la carga.']
];

export default function UploadCsvPage() {
  const { user } = useAuth();
  const fileInput = useRef(null);
  const [file, setFile] = useState(null);
  const [csv, setCsv] = useState(null);
  const [mapping, setMapping] = useState(null);
  const [step, setStep] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const preview = useMemo(
    () => csv && mapping ? previewSalesRows(csv, mapping) : [],
    [csv, mapping]
  );
  const validRows = preview.filter((row) => row.errores.length === 0);
  const invalidRows = preview.filter((row) => row.errores.length > 0);
  const options = csv ? getSalesColumnOptions(csv.headers) : [];

  async function selectFile(selectedFile) {
    if (!selectedFile) return;
    setError('');
    setResult(null);
    setFile(null);
    setCsv(null);
    setMapping(null);
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('Selecciona un archivo con extensión .csv.');
      return;
    }
    if (selectedFile.size > MAX_FILE_BYTES) {
      setError('El archivo supera el límite de 5 MB.');
      return;
    }
    try {
      const parsed = parseCsvText(await selectedFile.text());
      if (parsed.rows.length > MAX_IMPORT_ROWS) {
        throw new Error(`El archivo supera el máximo de ${MAX_IMPORT_ROWS} filas por carga.`);
      }
      setFile(selectedFile);
      setCsv(parsed);
      setMapping(guessSalesMapping(parsed.headers));
      setStep(1);
    } catch (caught) {
      setFile(null);
      setCsv(null);
      setMapping(null);
      setError(caught.message || 'No pudimos leer este archivo CSV.');
    }
  }

  function updateMapping(field, value) {
    setMapping((current) => ({ ...current, [field]: Number(value) }));
  }

  function downloadInvalid() {
    const lines = [
      ['Fila', 'Producto', 'Errores'],
      ...invalidRows.map((row) => [row.fila, row.venta.producto, row.errores.join(' ')])
    ];
    const content = `\uFEFF${lines.map((line) => line.map(toCsvCell).join(',')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'filas-invalidas.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function confirmImport() {
    setBusy(true);
    setError('');
    try {
      const response = await uploadsApi.confirm({
        archivo: file.name,
        ventas: validRows.map((row) => row.venta)
      });
      setResult(response);
    } catch (caught) {
      setError(caught.message || 'No pudimos guardar las ventas. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  function canContinueFromMapping() {
    if (REQUIRED_COLUMNS.some(([field]) => mapping?.[field] < 0)) {
      setError('Asigna la columna de producto o servicio.');
      return false;
    }
    if (mapping.total < 0 && mapping.precioUnitario < 0) {
      setError('Asigna una columna de total o precio unitario.');
      return false;
    }
    if (!validRows.length) {
      setError('No hay filas válidas para importar. Revisa las columnas asignadas.');
      return false;
    }
    setError('');
    return true;
  }

  return (
    <div className="agent-page csv-import">
      <div className="mitis-page-head">
        <div><p>Carga de datos · {user?.organization || 'Tu empresa'}</p><h1>Carga de ventas CSV</h1></div>
      </div>
      <div className="agent-stepper" aria-label={`Paso ${step} de 3`}>
        <span className={step >= 1 ? 'active' : ''}>1 Archivo</span><i />
        <span className={step >= 2 ? 'active' : ''}>2 Mapeo</span><i />
        <span className={step >= 3 ? 'active' : ''}>3 Confirmación</span>
      </div>

      {step === 1 && (
        <section className="csv-layout">
          <button
            className={`agent-upload${dragging ? ' dragging' : ''}`}
            type="button"
            onClick={() => fileInput.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              selectFile(event.dataTransfer.files?.[0]);
            }}
          >
            {file ? <FileSpreadsheet size={28} /> : <Upload size={28} />}
            <strong>{file?.name || 'Selecciona un archivo CSV'}</strong>
            <span>{csv ? `${csv.rows.length} filas · ${csv.headers.length} columnas` : 'Hasta 5 MB y 10.000 filas por carga'}</span>
            <small>Arrastra aquí el archivo o haz clic para seleccionarlo</small>
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(event) => {
              selectFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <aside className="breidy-suggestion">
            <Sparkles size={16} />
            <div><strong>Revisaremos el formato antes de guardar</strong><p>Podrás asignar las columnas y corregir filas que no sean válidas.</p></div>
          </aside>
          {csv && (
            <div className="csv-map-panel" style={{ gridColumn: '1 / -1' }}>
              <div className="csv-preview-heading">
                <strong>Previsualización del archivo</strong>
                <span>Mostrando {Math.min(csv.rows.length, 5)} de {csv.rows.length} filas</span>
              </div>
              <div className="agent-mapping csv-preview-table">
                <table className="mitis-table">
                  <thead>
                    <tr>{csv.headers.map((header, idx) => <th key={idx}>{header || `Columna ${idx + 1}`}</th>)}</tr>
                  </thead>
                  <tbody>
                    {csv.rows.slice(0, 5).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {csv.headers.map((_, cIdx) => <td key={cIdx}>{row[cIdx] ?? '—'}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {step === 2 && csv && mapping && (
        <>
          <section className="csv-map-panel">
            <div className="csv-map-fields">
              {MAPPING_FIELDS.map(([field, label, hint]) => (
                <label key={field}>
                  <span>{label}{REQUIRED_COLUMNS.some(([required]) => required === field) && <b> *</b>}</span>
                  <select
                    value={mapping[field]}
                    onChange={(event) => updateMapping(field, event.target.value)}
                    aria-label={`Columna ${label}`}
                  >
                    <option value={-1}>
                      {field === 'cantidad' ? `No asignada (${DEFAULT_QUANTITY} por fila)` : 'No asignada'}
                    </option>
                    {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
                  </select>
                  <small>{hint}</small>
                </label>
              ))}
            </div>
            <div className="csv-preview-heading">
              <strong>Vista previa</strong>
              <span>{validRows.length} válidas · {invalidRows.length} con errores</span>
            </div>
            <div className="agent-mapping csv-preview-table">
              <table className="mitis-table">
                <thead><tr><th>Fila</th><th>Producto</th><th>Cantidad</th><th>Total</th><th>Validación</th></tr></thead>
                <tbody>
                  {preview.slice(0, 8).map((row) => (
                    <tr key={row.fila}>
                      <td>{row.fila}</td><td>{row.venta.producto || '—'}</td>
                      <td>{Number.isFinite(row.venta.cantidad) ? row.venta.cantidad : '—'}</td>
                      <td>{Number.isFinite(row.venta.precio_total) ? row.venta.precio_total.toFixed(2) : '—'}</td>
                      <td>{row.errores.length ? row.errores.join(' ') : 'Lista'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {invalidRows.length > 0 && (
              <button type="button" className="mitis-button secondary" onClick={downloadInvalid}>
                <Download size={14} /> Descargar filas con errores
              </button>
            )}
          </section>
        </>
      )}

      {step === 3 && (
        <section className="csv-confirm-panel">
          {result ? (
            <div className="csv-import-success" role="status">
              <span><Check size={24} /></span>
              <h2>Carga completada</h2>
              <p>Se guardaron {result.filasImportadas ?? validRows.length} ventas del archivo {file.name}.</p>
              {invalidRows.length > 0 && <p>{invalidRows.length} filas con errores no fueron importadas.</p>}
            </div>
          ) : (
            <>
              <FileSpreadsheet size={30} />
              <h2>Confirma la carga</h2>
              <p><strong>{file?.name}</strong></p>
              <p>{validRows.length} ventas listas para importar{invalidRows.length ? ` · ${invalidRows.length} filas se omitirán por errores` : ''}.</p>
              <p>Los productos nuevos se agregarán a tu catálogo. Las ventas se guardarán en tu empresa.</p>
              <div className="csv-preview-heading" style={{ width: '100%', marginTop: '1rem' }}>
                <strong>Previsualización del documento a crear</strong>
                <span>
                  {validRows.reduce((acc, row) => acc + (row.venta.cantidad || 0), 0)} unidades · Total{' '}
                  {validRows.reduce((acc, row) => acc + (row.venta.precio_total || 0), 0).toFixed(2)}
                </span>
              </div>
              <div className="agent-mapping csv-preview-table" style={{ width: '100%' }}>
                <table className="mitis-table">
                  <thead>
                    <tr><th>Producto</th><th>Cantidad</th><th>Total</th><th>Fecha</th></tr>
                  </thead>
                  <tbody>
                    {validRows.slice(0, 8).map((row) => (
                      <tr key={row.fila}>
                        <td>{row.venta.producto}</td>
                        <td>{row.venta.cantidad}</td>
                        <td>{row.venta.precio_total.toFixed(2)}</td>
                        <td>{row.venta.fecha || 'Sin fecha'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {invalidRows.length > 0 && <button type="button" className="mitis-button secondary" onClick={downloadInvalid}><Download size={14} /> Descargar filas con errores</button>}
            </>
          )}
        </section>
      )}

      {error && <p className="owner-agent-message" role="alert">{error}</p>}
      <div className="agent-actions">
        {result ? (
          <button className="mitis-button primary" type="button" onClick={() => { setResult(null); setFile(null); setCsv(null); setMapping(null); setStep(1); }}>
            Cargar otro archivo <ArrowRight size={16} />
          </button>
        ) : (
          <>
            {step > 1 && <button className="mitis-button secondary" type="button" onClick={() => { setError(''); setStep(step - 1); }}><ArrowLeft size={16} /> Atrás</button>}
            {step === 1 && <button className="mitis-button primary" type="button" disabled={!csv} onClick={() => { setError(''); setStep(2); }}>Continuar al mapeo <ArrowRight size={16} /></button>}
            {step === 2 && <button className="mitis-button primary" type="button" onClick={() => { if (canContinueFromMapping()) setStep(3); }}>Revisar carga <ArrowRight size={16} /></button>}
            {step === 3 && <button className="mitis-button primary" type="button" disabled={busy} onClick={confirmImport}>{busy ? 'Guardando ventas…' : 'Confirmar e importar'} <ArrowRight size={16} /></button>}
          </>
        )}
      </div>
    </div>
  );
}
