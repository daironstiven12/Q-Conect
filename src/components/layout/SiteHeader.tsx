import { useCallback, useEffect, useRef, useState } from 'react';
import { Map, Menu, X } from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Logo } from '../common/Logo';
import { NavLinks } from '../navigation/NavLinks';
import { headerCta } from '../../config/navigation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useHeaderState } from '../../hooks/useHeaderState';
import { useAuth } from '../../features/auth/AuthProvider';
import { LogOut, PanelLeft, User } from 'lucide-react';

/**
 * Header. Name-only logo; totally transparent over hero; glass when scrolled.
 * 68-72px desktop / 60px mobile; no gray line; keyboard-only focus; safe-area.
 * Mobile: logo + menu button only; fullscreen deep-green menu; cascade;
 * "Explorar Mapa" inside menu.
 */
export function SiteHeader() {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const reduced = usePrefersReducedMotion();
  const location = useLocation();
  const { state, mapPage, menuOpen, setMenuOpen } = useHeaderState();

  const closeMenu = useCallback(() => setMenuOpen(false), [setMenuOpen]);

  // pages that open with a dark photo banner under the transparent header
  const overHero = location.pathname === '/' || location.pathname === '/destinos';
  // same institutional variant; on the map page it sits on a solid green bar instead of a photo
  const institutional = (overHero || mapPage) && state === 'top' && !menuOpen;

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    // prevent background scroll while fullscreen menu
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prev;
    };
  }, [menuOpen, closeMenu]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 992px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) closeMenu();
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [closeMenu]);

  return (
    <header
      data-state={state}
      className={`site-header site-header--${state}${menuOpen ? ' site-header--menu-open' : ''}${institutional ? ' qc-home' : ''}${institutional && mapPage ? ' site-header--bar' : ''}`}
    >
      <div className="container site-header__inner">
        <Link className="site-header__brand" to="/" aria-label="Q-Conecta — inicio">
          <Logo variant={institutional ? 'on-dark' : 'on-light'} kind="name" />
        </Link>

        <nav className="site-header__nav" aria-label="Navegación principal">
          <NavLinks className="site-header__links" layoutScope="desktop" />
        </nav>

        <div className="site-header__actions">
          <Link className="site-header__cta" to={headerCta.href}>
            <Map size={16} aria-hidden="true" /> {headerCta.label}{' '}
            <span className="site-header__cta-arrow" aria-hidden="true">
              →
            </span>
          </Link>
          <AuthButton />
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <motion.div
          className="mobile-menu"
          id="mobile-menu"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <nav aria-label="Navegación móvil">
            <NavLinks onNavigate={closeMenu} className="mobile-menu__links" layoutScope="mobile" />
            <Link
              className="site-header__cta mobile-menu__cta"
              to={headerCta.href}
              onClick={closeMenu}
            >
              <Map size={18} aria-hidden="true" /> {headerCta.label}{' '}
              <span aria-hidden="true">→</span>
            </Link>
          </nav>
        </motion.div>
      )}
    </header>
  );
}


function AuthButton() {
  const { user, cargando, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.rol === 'gestor_conectividad' || user?.rol === 'superadministrador';

  if (cargando) return null;
  if (!user) return <Link className="site-header__login" to="/iniciar-sesion"><User size={16} aria-hidden="true" /> Iniciar sesión</Link>;
  return (
    <div className="site-header__account">
      <button type="button" className="site-header__account-btn" onClick={() => setOpen((o)=>!o)} aria-expanded={open} aria-label="Menú de cuenta">
        <User size={16} aria-hidden="true" /> {user.nombre}
      </button>
      {open && (
        <div className="site-header__account-menu">
          <Link to="/perfil" onClick={() => setOpen(false)}>Perfil</Link>
          {isAdmin && <Link to="/admin/gestion-conectividad" onClick={() => setOpen(false)}><PanelLeft size={14} aria-hidden="true" /> Panel</Link>}
          <button type="button" onClick={async () => { setOpen(false); navigate('/'); await cerrarSesion(); }}><LogOut size={14} aria-hidden="true" /> Cerrar sesión</button>
        </div>
      )}
    </div>
  );
}
