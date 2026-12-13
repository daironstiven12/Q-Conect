import { useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  Search,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { ROL_LABELS } from '../../auth/types';
import {
  useGestion,
  nodoById,
  municipioNombreDeNodo,
  fotoPrincipal,
  etiquetaConexion,
  type GestionState,
} from '../data/store';
import { TIPO_NODO_LABEL, CATEGORIA_LABEL } from '../data/catalogs';
import { coincide } from '../ui/format';
import { SECCIONES, rutaSeccion, type Seccion } from './secciones';
import { usePopover } from './usePopover';

interface Aviso {
  id: string;
  texto: string;
  to: string;
}

/** Demo notifications computed from the current data (nothing is invented). */
function avisos(s: GestionState): Aviso[] {
  const out: Aviso[] = [];
  const conPend = s.conexiones.filter(
    (c) => !c.archivadoEn && c.estadoVerificacion === 'pending',
  ).length;
  if (conPend)
    out.push({
      id: 'con',
      texto: `${conPend} conexión(es) pendientes de verificación`,
      to: `${rutaSeccion('verificaciones')}?tipo=conexion&estado=pending`,
    });
  const desPend = s.destinos.filter(
    (d) => !d.archivadoEn && d.estadoVerificacion === 'pending',
  ).length;
  if (desPend)
    out.push({
      id: 'des',
      texto: `${desPend} destino(s) pendientes de verificación`,
      to: `${rutaSeccion('verificaciones')}?tipo=destino&estado=pending`,
    });
  const upd = [...s.conexiones, ...s.destinos].filter(
    (x) => !x.archivadoEn && x.estadoVerificacion === 'needs_update',
  ).length;
  if (upd)
    out.push({
      id: 'upd',
      texto: `${upd} registro(s) requieren actualización`,
      to: `${rutaSeccion('verificaciones')}?estado=needs_update`,
    });
  const sinCoord = s.nodos.filter((n) => !n.archivadoEn && n.latitud === null).length;
  if (sinCoord)
    out.push({
      id: 'coord',
      texto: `${sinCoord} nodo(s) sin coordenadas registradas`,
      to: `${rutaSeccion('nodos')}?ubicacion=sin`,
    });
  const sinFoto = s.destinos.filter((d) => !d.archivadoEn && !fotoPrincipal(s, d.nodoId)).length;
  if (sinFoto)
    out.push({
      id: 'foto',
      texto: `${sinFoto} destino(s) sin foto principal`,
      to: `${rutaSeccion('destinos')}?foto=sin`,
    });
  return out;
}

interface Resultado {
  id: string;
  titulo: string;
  detalle: string;
  to: string;
}

function buscar(s: GestionState, q: string): Resultado[] {
  if (q.trim().length < 2) return [];
  const out: Resultado[] = [];
  for (const m of s.municipios) {
    const n = nodoById(s, m.nodoId);
    if (n && coincide(`${n.nombre} ${m.codigoDivipola}`, q))
      out.push({
        id: m.id,
        titulo: n.nombre,
        detalle: `Municipio · DIVIPOLA ${m.codigoDivipola}`,
        to: `${rutaSeccion('municipios')}?ver=${m.id}`,
      });
  }
  for (const n of s.nodos) {
    if (n.tipo !== 'municipality' && coincide(n.nombre, q))
      out.push({
        id: n.id,
        titulo: n.nombre,
        detalle: `${TIPO_NODO_LABEL[n.tipo]} · ${municipioNombreDeNodo(s, n)}`,
        to: `${rutaSeccion('nodos')}?ver=${n.id}`,
      });
  }
  for (const d of s.destinos) {
    const n = nodoById(s, d.nodoId);
    if (n && coincide(`${n.nombre} ${d.descripcion ?? ''}`, q))
      out.push({
        id: d.id,
        titulo: n.nombre,
        detalle: `Destino ${CATEGORIA_LABEL[d.categoria].toLowerCase()}`,
        to: `${rutaSeccion('destinos')}?ver=${d.id}`,
      });
  }
  for (const c of s.conexiones) {
    const label = etiquetaConexion(s, c);
    if (coincide(label, q))
      out.push({
        id: c.id,
        titulo: label,
        detalle: 'Conexión',
        to: `${rutaSeccion('conexiones')}?ver=${c.id}`,
      });
  }
  return out.slice(0, 8);
}

export function Topbar({ seccion }: { seccion: Seccion | undefined }) {
  const state = useGestion();
  const { user, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen, menuRef] = usePopover();
  const [notifOpen, setNotifOpen, notifRef] = usePopover();
  const [perfilOpen, setPerfilOpen, perfilRef] = usePopover();
  const [searchOpen, setSearchOpen, searchRef] = usePopover();
  const [q, setQ] = useState('');
  const [mobileSearch, setMobileSearch] = useState(false);
  const lista = useMemo(() => avisos(state), [state]);
  const firma = lista.map((a) => a.texto).join('|');
  const [visto, setVisto] = useState('');
  const resultados = useMemo(() => buscar(state, q), [state, q]);
  const iniciales = `${user?.nombre?.[0] ?? ''}${user?.apellido?.[0] ?? ''}`.toUpperCase() || 'D';
  // Module is open without login in this frontend-only stage: show a neutral demo identity.
  const nombreVisible = user ? `${user.nombre} ${user.apellido}` : 'Modo demostración';
  const rolVisible = user ? ROL_LABELS[user.rol] : 'Sin sesión iniciada';

  function ir(to: string) {
    setSearchOpen(false);
    setQ('');
    setMobileSearch(false);
    navigate(to);
  }

  return (
    <header className="gx-top">
      <div className="gx-top__row">
        {/* mobile / tablet section menu */}
        <div className="gx-top__menu" ref={menuRef}>
          <button
            type="button"
            className="gx-icon-btn gx-top__menu-btn"
            aria-expanded={menuOpen}
            aria-controls="gx-mobile-nav"
            aria-label="Menú de secciones"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
          {menuOpen && (
            <nav
              id="gx-mobile-nav"
              className="gx-dropdown gx-mnav"
              aria-label="Secciones de gestión"
            >
              <ul>
                {SECCIONES.map((s) => (
                  <li key={s.path}>
                    <NavLink
                      to={rutaSeccion(s.path)}
                      end
                      className={({ isActive }) => `gx-mnav__link ${isActive ? 'is-active' : ''}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <s.icon size={18} aria-hidden="true" />
                      <span>{s.label}</span>
                    </NavLink>
                  </li>
                ))}
                <li className="gx-mnav__sep">
                  <Link to="/" className="gx-mnav__link" onClick={() => setMenuOpen(false)}>
                    <Globe size={18} aria-hidden="true" />
                    <span>Volver al sitio público</span>
                  </Link>
                </li>
              </ul>
            </nav>
          )}
        </div>

        <div className="gx-top__titles">
          <nav aria-label="Ruta de navegación" className="gx-crumbs">
            <ol>
              <li>
                <Link to={rutaSeccion('')}>Gestión</Link>
              </li>
              {seccion && seccion.path !== '' && (
                <li>
                  <ChevronRight size={13} aria-hidden="true" />
                  <span aria-current="page">{seccion.label}</span>
                </li>
              )}
            </ol>
          </nav>
          <h1 className="gx-top__title">{seccion?.title ?? 'Sección no encontrada'}</h1>
        </div>

        <div className="gx-top__actions">
          <div className={`gx-gsearch ${mobileSearch ? 'is-mobile-open' : ''}`} ref={searchRef}>
            <Search size={17} aria-hidden="true" className="gx-gsearch__icon" />
            <input
              type="search"
              className="gx-input gx-gsearch__input"
              placeholder="Buscar municipios, nodos, destinos…"
              aria-label="Búsqueda global en gestión"
              aria-expanded={searchOpen && q.trim().length >= 2}
              aria-controls="gx-gsearch-res"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && resultados[0]) ir(resultados[0].to);
              }}
            />
            {searchOpen && q.trim().length >= 2 && (
              <div id="gx-gsearch-res" className="gx-dropdown gx-gsearch__res">
                {resultados.length === 0 ? (
                  <p className="gx-dropdown__empty">Sin resultados para «{q.trim()}».</p>
                ) : (
                  <ul aria-label="Resultados">
                    {resultados.map((r) => (
                      <li key={r.id}>
                        <Link to={r.to} className="gx-gsearch__item" onClick={() => ir(r.to)}>
                          <span>{r.titulo}</span>
                          <small>{r.detalle}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            className="gx-icon-btn gx-top__search-btn"
            aria-label={mobileSearch ? 'Cerrar búsqueda' : 'Abrir búsqueda'}
            aria-expanded={mobileSearch}
            onClick={() => setMobileSearch((o) => !o)}
          >
            {mobileSearch ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Search size={20} aria-hidden="true" />
            )}
          </button>

          <div className="gx-pop" ref={notifRef}>
            <button
              type="button"
              className="gx-icon-btn gx-bell"
              aria-expanded={notifOpen}
              aria-controls="gx-notif"
              aria-label={`Notificaciones${firma !== visto && lista.length ? `, ${lista.length} nuevas` : ''}`}
              onClick={() => {
                setNotifOpen((o) => !o);
                setVisto(firma);
              }}
            >
              <Bell size={20} aria-hidden="true" />
              {firma !== visto && lista.length > 0 && (
                <span className="gx-bell__dot">{lista.length}</span>
              )}
            </button>
            {notifOpen && (
              <div id="gx-notif" className="gx-dropdown gx-notif">
                <p className="gx-dropdown__title">Notificaciones</p>
                <p className="gx-dropdown__sub">
                  Calculadas con los datos de demostración actuales.
                </p>
                {lista.length === 0 ? (
                  <p className="gx-dropdown__empty">No hay avisos pendientes.</p>
                ) : (
                  <ul>
                    {lista.map((a) => (
                      <li key={a.id}>
                        <Link
                          to={a.to}
                          className="gx-notif__item"
                          onClick={() => setNotifOpen(false)}
                        >
                          <span className="gx-notif__dot" aria-hidden="true" />
                          {a.texto}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="gx-pop" ref={perfilRef}>
            <button
              type="button"
              className="gx-profile"
              aria-expanded={perfilOpen}
              aria-controls="gx-perfil"
              onClick={() => setPerfilOpen((o) => !o)}
            >
              <span className="gx-avatar" aria-hidden="true">
                {iniciales}
              </span>
              <span className="gx-profile__text">
                <span className="gx-profile__name">{nombreVisible}</span>
                <span className="gx-profile__role">{rolVisible}</span>
              </span>
              <ChevronDown size={16} aria-hidden="true" className="gx-profile__chev" />
              <span className="visually-hidden">Menú de perfil</span>
            </button>
            {perfilOpen && (
              <div id="gx-perfil" className="gx-dropdown gx-perfil">
                <div className="gx-perfil__head">
                  <span className="gx-avatar gx-avatar--lg" aria-hidden="true">
                    {iniciales}
                  </span>
                  <div>
                    <p className="gx-perfil__name">{nombreVisible}</p>
                    {user && <p className="gx-perfil__mail">{user.correo}</p>}
                    <p className="gx-perfil__role">{rolVisible}</p>
                  </div>
                </div>
                <ul>
                  {user && (
                    <li>
                      <Link
                        to="/perfil"
                        className="gx-perfil__item"
                        onClick={() => setPerfilOpen(false)}
                      >
                        <User size={17} aria-hidden="true" /> Mi perfil
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link to="/" className="gx-perfil__item" onClick={() => setPerfilOpen(false)}>
                      <Globe size={17} aria-hidden="true" /> Ir al sitio público
                    </Link>
                  </li>
                  {user && (
                    <li>
                      <button
                        type="button"
                        className="gx-perfil__item gx-perfil__item--danger"
                        onClick={async () => {
                          setPerfilOpen(false);
                          navigate('/', { replace: true });
                          await cerrarSesion();
                        }}
                      >
                        <LogOut size={17} aria-hidden="true" /> Cerrar sesión
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
