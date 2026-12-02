/**
 * @module src/components/landing/LandingHeader
 * @responsibility Encabezado compacto, accesible y responsive para la experiencia pública.
 */
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search } from 'lucide-react';

const NAV_LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/explorar', label: 'Explorar' },
  { to: '/buscar', label: 'Catálogo' },
  { to: '/planes', label: 'Planes' },
  { to: '/ingresar', label: 'Acceso' },
  { to: '/prohibido', label: 'Soporte' }
];

export default function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const handleSearchClick = () => {
    navigate('/buscar');
  };

  return (
    <header className={`land-header ${scrolled ? 'land-header--scrolled' : ''}`} role="banner">
      <div className="land-header__inner">
        <Link className="land-header__brand" to="/" aria-label="MITIS, inicio">
          <img src="/src/img/MITIS-Logo.jpeg" alt="" loading="eager" width="32" height="32" />
          <span>MITIS</span>
        </Link>

        <nav className="land-header__nav" aria-label="Principal">
          <ul>
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link className={location.pathname === link.to ? 'active' : ''} to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="land-header__actions">
          <button
            type="button"
            className="land-header__icon-btn"
            aria-label="Buscar"
            onClick={handleSearchClick}
          >
            <Search size={20} />
          </button>
          <Link className="btn btn--primary land-header__cta" to="/planes">Suscribirse</Link>
          <button
            type="button"
            className="land-header__menu-btn"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="land-header__mobile" role="dialog" aria-modal="true" aria-label="Menú de navegación">
          <nav aria-label="Móvil">
            <ul>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} onClick={() => setMenuOpen(false)}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link className="btn btn--primary" to="/planes" onClick={() => setMenuOpen(false)}>Suscribirse</Link>
        </div>
      )}
    </header>
  );
}
