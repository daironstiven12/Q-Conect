import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

export type HeaderState = 'top' | 'pill';

/** Single source of header state. Hysteresis 24px/8px, rAF, route reset. */
export function useHeaderState(): { state: HeaderState; mapPage: boolean; menuOpen: boolean; setMenuOpen: (v: boolean) => void } {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const mapPage = location.pathname === '/mapa-turistico';

  // route change resets correctly + close menu
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled((prev) => {
          if (prev) return y > 8; // exit at <=8px
          return y >= 24; // enter at >=24px
        });
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // re-evaluate on route change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setScrolled(window.scrollY >= 24 && window.scrollY > 8);
  }, [location.pathname]);

  // the map page never scrolls: it keeps the full-width institutional bar (solid, see SiteHeader)
  const state: HeaderState = menuOpen || (scrolled && !mapPage) ? 'pill' : 'top';

  return { state, mapPage, menuOpen, setMenuOpen };
}
