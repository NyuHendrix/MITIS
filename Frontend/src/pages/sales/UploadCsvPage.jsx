import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Check, Download, Sparkles, Upload } from 'lucide-react';

export default function UploadCsvPage() {
  const location = useLocation();
  const [step,setStep] = useState(location.pathname.includes('procesando') || location.pathname === '/estado/procesando' ? 3 : 1);
  const [progress] = useState(78);
  const [fileName,setFileName] = useState('ventas-noviembre.csv');
  const [dragging,setDragging] = useState(false);
  const fileInput = useRef(null);
  const [mappings,setMappings] = useState([
    ['Fecha transacción','fecha_venta','98 %'],
    ['Nombre_Producto','nombre_producto','100 %'],
    ['Cant_Vendida','cantidad','96 %'],
    ['Precio_Unit_CRC','precio_unitario','94 %'],
    ['Metodo_Pago','metodo_pago','99 %']
  ]);
  const updateMapping=(index,value)=>setMappings((current)=>current.map((row,rowIndex)=>rowIndex===index?[row[0],value,row[2]]:row));
  const selectFile=(file)=>{
    if (!file) return;
    setFileName(file.name);
  };
  const downloadInvalid=()=>{
    const csv='fila,valor,detalle\n8,precio vacio,Falta el precio unitario\n21,fecha 31/13,Formato de fecha invalido';
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a'); link.href=url; link.download='filas-invalidas.csv'; link.click(); URL.revokeObjectURL(url);
  };
  const processing = step === 3;
  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Carga de datos · Café Central</p><h1>{processing?'Organizando tus datos con calma…':'Carga de ventas CSV'}</h1></div></div>
      {processing ? (
        <section className="processing-card">
          <img src="/src/img/Loading.jpeg" alt="Breidy procesando"/>
          <div className="processing-card__content">
            <span className="processing-chip"><span/>Procesando con calma</span>
            <h2>{progress}%</h2>
            <div className="agent-progress"><span style={{width:`${progress}%`}}/></div>
            <div className="processing-checklist">
              {[['Archivo recibido',true],['Validación de formato',true],['Conciliando con Hacienda…',progress>78],['Verificando firmas XML',progress>=79]].map(([label,done])=><span className={done?'done':''} key={label}><Check size={14}/>{label}</span>)}
            </div>
            <p className="processing-warning">No cierres esta ventana. Estamos verificando tu información.</p>
          </div>
        </section>
      ) : (
        <>
          <div className="agent-stepper" aria-label={`Paso ${step} de 3`}><span className={step>=1?'active':''}>1 Archivo</span><i/><span className={step>=2?'active':''}>2 Mapeo</span><i/><span className={step>=3?'active':''}>3 Confirmación</span></div>
          {step===1 ? (
            <section className="csv-layout">
              <button
                className={`agent-upload${dragging?' dragging':''}`}
                type="button"
                onClick={()=>fileInput.current?.click()}
                onDragOver={(event)=>{event.preventDefault();setDragging(true);}}
                onDragLeave={()=>setDragging(false)}
                onDrop={(event)=>{event.preventDefault();setDragging(false);selectFile(event.dataTransfer.files?.[0]);}}
              ><Upload size={28}/><strong>{fileName}</strong><span>1.012 filas detectadas · 184 KB</span><small>Suelta un CSV o selecciona un archivo</small></button>
              <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={(event)=>selectFile(event.target.files?.[0])}/>
              <aside className="breidy-suggestion"><Sparkles size={16}/><div><strong>Breidy encontró la estructura</strong><p>El archivo parece contener ventas con 5 columnas clave.</p></div></aside>
            </section>
          ) : (
            <section className="csv-layout csv-layout--mapping">
              <aside className="breidy-suggestion"><Sparkles size={16}/><div><strong>He asociado 5 de las 5 columnas clave</strong><p>Breidy verificó coincidencias con el catálogo de Café Central.</p></div></aside>
              <div className="agent-card agent-mapping">
                <h2>Asignación de columnas</h2>
                <table className="mitis-table"><thead><tr><th>Tu archivo</th><th>Campo MITIS</th><th>Coincidencia</th></tr></thead><tbody>{mappings.map(([from,to,pct],index)=><tr key={from}><td>{from}</td><td><select className="agent-field" aria-label={`Asignar ${from}`} value={to} onChange={(event)=>updateMapping(index,event.target.value)}>{['fecha_venta','nombre_producto','cantidad','precio_unitario','metodo_pago','ignorar'].map((field)=><option key={field} value={field}>{field}</option>)}</select></td><td><span className="mitis-status">{pct}</span></td></tr>)}</tbody></table>
              </div>
              <div className="agent-diagnostic"><strong>Diagnóstico previo</strong><span className="valid">1.000 filas válidas</span><span className="safe">12 en bandeja segura</span><button type="button" className="mitis-button secondary" onClick={downloadInvalid}><Download size={14}/> Descargar filas inválidas</button></div>
            </section>
          )}
          <div className="agent-actions">{step>1&&<button className="mitis-button secondary" onClick={()=>setStep(step-1)}>Atrás</button>}<button className="mitis-button primary" onClick={()=>step<3?setStep(step+1):setStep(3)}>{step===2?'Continuar a confirmación':'Continuar al mapeo'} <ArrowRight size={16}/></button></div>
        </>
      )}
    </div>
  );
}
