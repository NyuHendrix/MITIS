import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp, Building2, Check, ChevronDown, ChevronRight, Database,
  FileText, Globe2, History, Link2, LoaderCircle, Mic, MicOff,
  Paperclip, Plus, Settings2, ShieldCheck, Sparkles, TrendingUp, Zap
} from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import ElectricBorder from '../../components/ElectricBorder.jsx';
import FoldText from '../../components/FoldText.jsx';
import Silk from '../../components/Silk.jsx';
import AgentRunResult from '../agents/AgentRunResult.jsx';
import './BreidyPage.css';

const reportPeriod = currentMonthRange();
const modes = [
  { id: 'analitico', label: 'Modo Analítico', icon: Zap },
  { id: 'ejecutivo', label: 'Modo Ejecutivo', icon: TrendingUp },
  { id: 'explorar', label: 'Explorar', icon: Sparkles }
];
const sources = [
  { name: 'ERP & Facturación', detail: '2024—2026', icon: Globe2 },
  { name: 'Inventario & Catálogos', detail: 'Sincronizado', icon: Database },
  { name: 'Base de Datos de Ventas', detail: 'Verificada', icon: FileText }
];

export default function BreidyPage() {
  const { user } = useAuth();
  const [evidence, setEvidence] = useState(true);
  const [mode, setMode] = useState('analitico');
  const [question, setQuestion] = useState('');
  const [askedQuestion, setAskedQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const [listening, setListening] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [speechError, setSpeechError] = useState('');
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const organization = user?.organizationName || user?.organization || user?.organizacion?.nombre || 'Mi Organización';
  const suggestions = [
    { title: 'Margen por producto', detail: 'Descubre tus productos más rentables', icon: TrendingUp, prompt: '¿Cuál es el margen por producto de este mes?' },
    { title: 'Pulso de ventas', detail: `${reportPeriod.desde} al ${reportPeriod.hasta}`, icon: Database, prompt: `Resume las ventas del ${reportPeriod.desde} al ${reportPeriod.hasta}` },
    { title: 'Tareas del asistente', detail: 'Automatiza tu día contable', icon: Sparkles, prompt: '¿Qué tareas hace el asistente contable?' },
    { title: 'Análisis de EBITDA', detail: 'Una mirada al último trimestre', icon: FileText, prompt: 'Analiza el EBITDA del último trimestre con evidencia' }
  ];

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const ask = async (value = question) => {
    const pregunta = value.trim();
    if (!pregunta || busy) return;
    setBusy(true);
    setAskedQuestion(pregunta);
    setError('');
    setResult(null);
    setSpeechError('');
    try {
      setResult(await agentsApi.run('breidy', { pregunta, modo: mode }, 'interpretar'));
      setQuestion('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setQuestion('');
    setAskedQuestion('');
    setResult(null);
    setError('');
    setSpeechError('');
    inputRef.current?.focus();
  };

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError('Tu navegador no admite dictado. Puedes escribir tu consulta.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'es-CR';
    recognition.interimResults = false;
    recognition.onstart = () => { setListening(true); setSpeechError(''); };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setSpeechError('No pude escucharte. Revisa el permiso del micrófono.');
    };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion((current) => `${current}${current ? ' ' : ''}${transcript}`);
      inputRef.current?.focus();
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const composer = (
    <ElectricBorder
      className="breidy-composer-border"
      color="#86a98e" glowColor="#c7a96b" speed={0.65} chaos={0.12}
      spread={0.3} thickness={0.8} strands={2} glow={0.35} intensity={0.55}
      arcs={0.25} flicker={0.18} borderRadius={18} theme="light"
      active={focused || busy || Boolean(question.trim())}
    >
      <form className="breidy-composer" onSubmit={(event) => { event.preventDefault(); ask(); }}>
        <div className="breidy-composer__modes" aria-label="Estilo de respuesta">
          {modes.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} className={mode === id ? 'is-active' : ''} onClick={() => setMode(id)} aria-pressed={mode === id}>
              <Icon size={13} />{label}
            </button>
          ))}
          <span className="breidy-composer__connection"><i />Conexión ERP activa</span>
        </div>
        <textarea
          ref={inputRef} value={question} rows={2}
          onChange={(event) => setQuestion(event.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              ask();
            }
          }}
          placeholder="Pregúntale a Breidy… (ej: “¿Cuál fue el margen del último mes con facturas verificadas?”)"
          aria-label="Pregunta para Breidy"
        />
        <div className="breidy-composer__footer">
          <span><kbd>Enter</kbd> para enviar · <kbd>Shift + Enter</kbd> para una nueva línea</span>
          <div>
            <Link to="/documentos" aria-label="Adjuntar datos" title="Adjuntar datos"><Paperclip size={18} /></Link>
            <Link to="/integraciones" aria-label="Ver fuentes de datos" title="Fuentes de datos"><Database size={18} /></Link>
            <button type="button" className={listening ? 'is-listening' : ''} onClick={toggleListening} aria-label={listening ? 'Detener dictado' : 'Dictar pregunta'}>
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
            <button className="breidy-composer__send" type="submit" disabled={busy || !question.trim()} aria-label="Enviar pregunta">
              {busy ? <LoaderCircle className="agent-loading" size={19} /> : <ArrowUp size={19} />}
            </button>
          </div>
        </div>
      </form>
    </ElectricBorder>
  );

  return (
    <div className="breidy-studio">
      <div className="breidy-studio__silk" aria-hidden="true">
        <Silk speed={1.3} scale={1.25} color="#eee9dc" sheenColor="#fffdf7" noiseIntensity={0.35} rotation={0.2} sheen={0.22} depth={0.18} glow={0.08} lightMode dpr={1.25} fade={0.18} />
      </div>
      <header className="breidy-studio__header">
        <div className="breidy-studio__title">
          <p>Orquestador con datos verificables</p>
          <div><h1>Chat con Breidy</h1><span className="breidy-version"><i />Breidy v2.4 <small>Sereno</small></span><span className="breidy-verified"><ShieldCheck size={12} />Datos verificados</span></div>
        </div>
        <nav className="breidy-studio__actions" aria-label="Opciones de Breidy">
          <Link to="/breidy/historial"><History size={15} />Historial</Link>
          <button type="button" className={evidence ? 'is-active' : ''} onClick={() => setEvidence((value) => !value)} aria-pressed={evidence}><ShieldCheck size={15} />Modo Evidencia</button>
          <Link to="/cuenta/perfil"><Building2 size={15} /><span>{organization}</span><ChevronDown size={13} /></Link>
        </nav>
      </header>

      <div className="breidy-studio__body">
        <aside className="breidy-panel">
          <div className="breidy-panel__identity">
            <div className="breidy-panel__avatar"><img src="/src/img/chatBot.jpeg" alt="Breidy, asistente de MITIS" /><i /></div>
            <div><strong>MITIS-Bot</strong><span>Asistente de Inteligencia<br />Organizacional</span></div>
          </div>
          <div className="breidy-panel__status"><span className="breidy-eyebrow">TU COMPAÑERO DE DATOS</span><h2>Breidy está sereno</h2><p>Consulta tus ventas con datos verificables.</p><div><i />Todos los sistemas operan con normalidad</div></div>
          <button className="breidy-panel__new" type="button" onClick={reset}><Plus size={16} />Nueva consulta</button>
          <section className="breidy-panel__sources">
            <button type="button" className="breidy-panel__section-title" onClick={() => setSourcesOpen((value) => !value)} aria-expanded={sourcesOpen} aria-controls="breidy-sources">CONTEXTO Y FUENTES<ChevronDown size={14} /></button>
            <div id="breidy-sources" className={sourcesOpen ? '' : 'is-collapsed'}>
              {sources.map(({ name, detail, icon: Icon }) => <div className="breidy-source" key={name}><Icon size={14} /><span><strong>{name}</strong><small>{detail}</small></span><Check size={14} /></div>)}
              <div className="breidy-source"><ShieldCheck size={14} /><span><strong>Modo de Respuesta</strong><small>Con evidencia adjunta</small></span><Check size={14} /></div>
            </div>
          </section>
          <section className="breidy-panel__recent">
            <p className="breidy-panel__section-title">EXPLORA CON BREIDY</p>
            {suggestions.map(({ title, prompt }) => <button type="button" key={title} onClick={() => ask(prompt)} disabled={busy}>{title}<ChevronRight size={13} /></button>)}
          </section>
          <div className="breidy-panel__footer"><Link to="/integraciones"><Settings2 size={14} />Configuración de datos<ChevronRight size={13} /></Link><div><span>Verificabilidad</span><strong>Alta</strong></div><div className="breidy-panel__meter"><i /></div><small><ShieldCheck size={11} />Tus datos permanecen en tu organización</small></div>
        </aside>

        <main className="breidy-stage">
          <div className="breidy-stage__content" aria-live="polite">
            {!askedQuestion && !busy && <>
              <div className="breidy-hero">
                <div className="breidy-hero__halo"><span /><img src="/src/img/chatBot.jpeg" alt="Breidy, tu asistente de inteligencia organizacional" /></div>
                <span className="breidy-hero__eyebrow"><Sparkles size={12} />CLARIDAD PARA CADA DECISIÓN</span>
                <h2><FoldText text="Habla con Breidy" fontSize={42} fontWeight={600} color="#35473a" duration={0.85} stagger={0.055} hinge="bottom" hoverRefold /></h2>
                <p>Tu asistente de inteligencia organizacional.<br />Consulta, analiza y verifica datos en tiempo real.</p>
              </div>
              <div className="breidy-quick-prompts">
                {suggestions.slice(0, 3).map(({ title, detail, prompt, icon: Icon }) => <button type="button" key={title} onClick={() => ask(prompt)}><Icon size={16} /><span><strong>{title}</strong><small>{detail}</small></span><ArrowUp size={13} /></button>)}
              </div>
            </>}
            {(askedQuestion || busy) && <div className="breidy-conversation-view">
              <div className="breidy-user-message"><span>Tú</span><p>{askedQuestion}</p></div>
              {busy && <div className="breidy-thinking"><img src="/src/img/chatBot.jpeg" alt="" /><div><strong>Breidy está conectando los puntos</strong><p>Consultando fuentes y verificando la evidencia…</p><span><i /><i /><i /></span></div></div>}
              {!busy && <div className="breidy-answer"><div className="breidy-answer__heading"><img src="/src/img/chatBot.jpeg" alt="" /><span><strong>Breidy</strong><small>Respuesta verificable</small></span><ShieldCheck size={16} /></div><AgentRunResult result={result} error={error} title="Respuesta de Breidy" showDetails={evidence} />{result && evidence && <details className="breidy-answer__evidence"><summary><Link2 size={13} />Ver cadena de evidencia</summary><AgentRunResult result={{ ...result, ia: undefined }} title="Datos y validaciones" /></details>}</div>}
            </div>}
          </div>
          <div className="breidy-stage__composer">{composer}{speechError && <p className="breidy-speech-error" role="alert">{speechError}</p>}<p className="breidy-stage__assurance"><ShieldCheck size={12} />Respuestas con enlaces directos a la evidencia de tu organización.</p></div>
        </main>
      </div>
    </div>
  );
}
