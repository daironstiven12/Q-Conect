import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/caveat/index.css';
import '@fontsource-variable/fraunces/index.css';
import './assets/styles/variables.css';
import './assets/styles/globals.css';
import './assets/styles/components.css';
import './assets/styles/home.css';
import './assets/styles/auth.css';
import './assets/styles/not-found.css';
import './assets/styles/destinos.css';
import './assets/styles/chatbot.css';
import './assets/styles/gestion.css';
import './assets/styles/intro.css';
import { App } from './app/App';
import { AppProviders } from './app/providers/AppProviders';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

// In development there must be NO active service worker; unregister any stale one.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  void navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => undefined);
  if ('caches' in window) void caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => undefined);
}

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
);
