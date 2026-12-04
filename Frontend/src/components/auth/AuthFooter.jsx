import { Link } from 'react-router-dom';

export default function AuthFooter({ compact = false }) {
  return (
    <footer className={`auth-footer ${compact ? 'auth-footer--compact' : ''}`}>
      <div className="auth-footer__links">
        <strong>© 2026 MITIS Costa Rica.</strong>
        <span>Sereno en apariencia, eficaz en resultado.</span>
        <nav aria-label="Enlaces legales">
          <Link to="/prohibido">Centro de Asistencia</Link>
          <Link to="/integraciones/contribuyentes">Comprobantes Electrónicos</Link>
          <Link to="/privacidad">Privacidad</Link>
        </nav>
      </div>
      <div className="auth-footer__seals" aria-label="Sellos de seguridad">
        <span>Pura Vida Data Security · Costa Rica</span>
        <span>Protección de datos conforme a la Ley N.º 8968</span>
        <span>Cifrado SHA-256 / TLS 1.3</span>
        <span>Hacienda ATV v4.4 conectado</span>
      </div>
    </footer>
  );
}
