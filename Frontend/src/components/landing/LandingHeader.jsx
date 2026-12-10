/**
 * @module src/components/landing/LandingHeader
 * @responsibility Encabezado compacto, accesible y responsive para la experiencia pública.
 */
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Sun, Moon } from 'lucide-react';
import PillNav from '../PillNav.jsx';
import { useTheme } from '../../hooks/useTheme.js';
import AccessibilityPanel from '../accessibility/AccessibilityPanel.jsx';
import mitisLogo from '../../img/MITIS-Logo.jpeg';

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/explorar', label: 'Explorar' },
  { href: '/buscar', label: 'Catálogo' },
  { href: '/planes', label: 'Planes' },
  { href: '/ingresar', label: 'Acceso' },
  { href: '/soporte', label: 'Soporte' }
];

const RouterLink = ({ href, ...props }) => <Link to={href} {...props} />;

export default function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const updateCompact = () => setCompact(media.matches);
    updateCompact();
    media.addEventListener?.('change', updateCompact);
    return () => media.removeEventListener?.('change', updateCompact);
  }, []);

  const handleSearchClick = () => {
    navigate('/buscar');
  };

  return (
    <header className={`land-header ${scrolled ? 'land-header--scrolled' : ''}`} role="banner">
      <div className="land-header__inner">
        <PillNav
          logo={mitisLogo}
          logoAlt="MITIS, inicio"
          logoHref="/"
          items={NAV_LINKS}
          activeHref={location.pathname}
          linkComponent={RouterLink}
          theme={isDark ? 'dark' : 'light'}
          layout="split"
          size="md"
          surface="glass"
          itemStyle="plain"
          hoverEffect="fill"
          indicator="dot"
          {...(!isDark && {
            highlightColor: '#d9e3da',
            highlightTextColor: '#1c3125',
            textColor: '#314b39'
          })}
          collapse={compact ? 'always' : 'auto'}
          openMenuLabel="Abrir menú"
          closeMenuLabel="Cerrar menú"
          ariaLabel="Navegación principal"
          className="land-header__pill-nav"
        />

        <div className="land-header__actions">
          <AccessibilityPanel />
          <button
            type="button"
            className="land-header__icon-btn land-header__theme-btn"
            aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            onClick={toggleTheme}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button
            type="button"
            className="land-header__icon-btn"
            aria-label="Buscar"
            onClick={handleSearchClick}
          >
            <Search size={20} />
          </button>
          <Link className="btn btn--primary land-header__cta" to="/planes">Suscribirse</Link>
        </div>
      </div>
    </header>
  );
}
