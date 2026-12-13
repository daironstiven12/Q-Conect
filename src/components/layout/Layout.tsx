import type { ReactNode } from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { useLocation } from 'react-router';
import { Chatbot } from '../../features/chatbot/Chatbot';
import { OfflineBanner } from '../common/OfflineBanner';
import { UpdatePrompt } from '../common/UpdatePrompt';
import { IntroSplash } from '../../features/intro/IntroSplash';

/** Full-screen auth screens (own split layout, no site header/footer). */
const AUTH_SCREENS = ['/iniciar-sesion', '/registro', '/olvide-contrasena', '/reset-password'];

/** Shared page layout: header + main + footer + global notices. */
export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isMapPage = location.pathname === '/mapa-turistico';
  const isAuthScreen = AUTH_SCREENS.includes(location.pathname);
  // The management module has its own admin layout (sidebar, topbar and <main>).
  if (location.pathname.startsWith('/admin/')) {
    return (
      <div className="app-shell app-shell--admin">
        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>
        <OfflineBanner />
        {children}
        {import.meta.env.PROD ? <UpdatePrompt /> : null}
      </div>
    );
  }
  return (
    <div className="app-shell">
      <IntroSplash />
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      {!isAuthScreen && <SiteHeader />}
      <OfflineBanner />
      <main id="contenido" className="app-main">
        {children}
      </main>
      {!isMapPage && !isAuthScreen && <SiteFooter />}
      {import.meta.env.PROD ? <UpdatePrompt /> : null}
      <Chatbot />
    </div>
  );
}
