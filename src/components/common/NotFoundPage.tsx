import type { PointerEvent } from 'react';
import { ArrowRight, Home, Map, MapPin, Route, type LucideIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { navigationItems } from '../../config/navigation';
import { DocumentTitle } from './DocumentTitle';
import { RouteLostScene } from './not-found/RouteLostScene';

/** Secondary shortcuts: real menu routes not already covered by the two main buttons. */
const SHORTCUT_ICONS: Record<string, LucideIcon> = { 'mapa-turistico': Map, rutas: Route };
const shortcuts = navigationItems.filter((item) => item.id in SHORTCUT_ICONS);

/** Subtle parallax: pointer position as CSS vars (-1..1); no React state, no re-render. */
function handlePointerMove(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--nf-px', (((event.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
  el.style.setProperty('--nf-py', (((event.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
}
function handlePointerLeave(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--nf-px', '0');
  event.currentTarget.style.setProperty('--nf-py', '0');
}

/** 404: the route breaks before the destination. Unknown routes only (`path="*"`). */
export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <section
      className="nf"
      aria-labelledby="not-found-title"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <DocumentTitle title="Página no encontrada" />
      <TopoBackdrop />

      <div className="nf__inner">
        <div className="nf__visual">
          <RouteLostScene />
        </div>

        <div className="nf__content">
          <p className="nf__eyebrow">
            <span className="nf__eyebrow-dot" aria-hidden="true" /> Error 404 · Ruta interrumpida
          </p>
          <h1 id="not-found-title" className="nf__title">
            Página no encontrada
          </h1>
          <p className="nf__text">
            La dirección que buscas no existe, ha cambiado o no está disponible temporalmente.
          </p>

          <dl className="nf__status">
            <div>
              <dt>Ruta solicitada</dt>
              <dd className="nf__status-path">{pathname}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <span className="nf__status-pill">Destino no encontrado</span>
              </dd>
            </div>
          </dl>

          <div className="nf__actions">
            <Link className="nf-btn nf-btn--primary" to="/">
              <Home size={19} aria-hidden="true" /> Volver al inicio
            </Link>
            <Link className="nf-btn nf-btn--secondary" to="/destinos">
              <MapPin size={19} aria-hidden="true" /> Explorar destinos
            </Link>
          </div>

          <nav className="nf__shortcuts" aria-label="Otras secciones">
            <span className="nf__shortcuts-label">También puedes continuar por</span>
            <ul>
              {shortcuts.map((item) => {
                const Icon = SHORTCUT_ICONS[item.id] ?? Map;
                return (
                  <li key={item.id}>
                    <Link className="nf-chip" to={item.href}>
                      <Icon size={16} aria-hidden="true" />
                      {item.id === 'mapa-turistico' ? 'Mapa turístico' : item.label}
                      <ArrowRight className="nf-chip__arrow" size={15} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}

/** Decorative topographic contours + faint grid (pure SVG, slow drift). */
function TopoBackdrop() {
  return (
    <div className="nf__backdrop" aria-hidden="true">
      <svg className="nf__topo" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <pattern id="nf-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path className="nf__grid-line" d="M48 0H0V48" />
          </pattern>
        </defs>
        <rect className="nf__grid" width="1200" height="800" fill="url(#nf-grid)" />
        <g className="nf__contours">
          <path d="M-50 620 C 150 540, 260 660, 430 600 S 700 470, 860 540 1120 640 1260 560" />
          <path d="M-50 670 C 170 590, 280 710, 450 650 S 720 520, 880 590 1140 690 1260 610" />
          <path d="M-50 720 C 190 640, 300 760, 470 700 S 740 570, 900 640 1160 740 1260 660" />
          <path d="M880 60 C 960 20, 1080 40, 1110 120 S 1060 260, 960 250 860 160 880 60 Z" />
          <path d="M910 90 C 970 60, 1050 75, 1072 130 S 1035 225, 965 218 895 150 910 90 Z" />
          <path d="M940 118 C 980 100, 1022 110, 1035 140 S 1012 190, 970 186 928 150 940 118 Z" />
          <path d="M-60 120 C 120 60, 240 180, 380 130 S 560 20, 700 70" />
          <path d="M-60 170 C 130 110, 250 230, 400 180 S 580 70, 720 120" />
        </g>
      </svg>
    </div>
  );
}
