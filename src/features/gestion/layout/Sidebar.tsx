import { NavLink } from 'react-router';
import { ArrowLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { SECCIONES, rutaSeccion } from './secciones';
import { siteConfig } from '../../../config/site';

/** Desktop sidebar (≥ 992px). Collapsible to an icon rail. */
export function Sidebar({ collapsed, onToggle, pendientes }: { collapsed: boolean; onToggle: () => void; pendientes: number }) {
  return (
    <aside className={`gx-side ${collapsed ? 'is-collapsed' : ''}`} aria-label="Menú del módulo">
      <div className="gx-side__brand">
        <img src={siteConfig.logoEmblemaSrc} alt="" className="gx-side__emblem" width={40} height={40} />
        <div className="gx-side__brand-text">
          <span className="gx-side__app">Q-Conecta</span>
          <span className="gx-side__module">Gestión de información turística</span>
        </div>
      </div>
      <nav className="gx-side__nav" aria-label="Secciones de gestión">
        <ul>
          {SECCIONES.map((s) => (
            <li key={s.path}>
              <NavLink to={rutaSeccion(s.path)} end className={({ isActive }) => `gx-side__link ${isActive ? 'is-active' : ''}`} title={collapsed ? s.label : undefined}>
                <s.icon size={19} aria-hidden="true" className="gx-side__icon" />
                <span className="gx-side__label">{s.label}</span>
                {s.path === 'verificaciones' && pendientes > 0 && (
                  <span className="gx-side__count" aria-label={`${pendientes} pendientes`}>
                    {pendientes}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="gx-side__foot">
        <NavLink to="/" className="gx-side__link gx-side__link--muted" title={collapsed ? 'Volver al sitio público' : undefined}>
          <ArrowLeft size={19} aria-hidden="true" className="gx-side__icon" />
          <span className="gx-side__label">Volver al sitio público</span>
        </NavLink>
        <button type="button" className="gx-side__link gx-side__toggle" onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'} title={collapsed ? 'Expandir menú' : undefined}>
          {collapsed ? <PanelLeftOpen size={19} aria-hidden="true" className="gx-side__icon" /> : <PanelLeftClose size={19} aria-hidden="true" className="gx-side__icon" />}
          <span className="gx-side__label">Contraer menú</span>
        </button>
      </div>
    </aside>
  );
}
