/**
 * @module src/components/landing/LandingFooter
 * @responsibility Pie público con navegación, legales y preferencias de cookies.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import CookiePreferences from './CookiePreferences.jsx';

const FOOTER_LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/explorar', label: 'Explorar' },
  { to: '/buscar', label: 'Catálogo' },
  { to: '/planes', label: 'Planes' },
  { to: '/prohibido', label: 'Soporte' },
  { to: '/terminos', label: 'Términos' },
  { to: '/privacidad', label: 'Privacidad' }
];

export default function LandingFooter() {
  const [cookiesOpen, setCookiesOpen] = useState(false);

  return (
    <>
      <footer className="land-footer">
        <div className="land-footer__inner">
          <div className="land-footer__brand">
            <img src="/src/img/MITIS-Logo.jpeg" alt="" width="32" height="32" />
            <strong>MITIS</strong>
            <p>Agentes de IA serenos para organizar, analizar y cumplir.</p>
          </div>
          <nav className="land-footer__links" aria-label="Pie de página">
            <ul>
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="land-footer__legal">
            <button type="button" className="land-footer__cookie-btn" onClick={() => setCookiesOpen(true)}>
              Preferencias de cookies
            </button>
            <span>© {new Date().getFullYear()} MITIS Costa Rica.</span>
          </div>
        </div>
      </footer>
      <CookiePreferences open={cookiesOpen} onClose={() => setCookiesOpen(false)} />
    </>
  );
}
