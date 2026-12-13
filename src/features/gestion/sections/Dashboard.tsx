import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router';
import {
  Activity,
  ArrowRight,
  Building2,
  Clock,
  ImagePlus,
  LayoutGrid,
  MapPin,
  Mountain,
  Plus,
  Sailboat,
  ShieldCheck,
  Waypoints,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { estadoUbicacion, etiquetaConexion, fotoPrincipal, nodoById, useGestion } from '../data/store';
import { ESTADO_LABEL, ESTADOS, TIPO_NODO_LABEL, TIPOS_NODO } from '../data/catalogs';
import type { EstadoVerificacion } from '../data/types';
import { EstadoBadge } from '../ui/Badge';
import { DemoNotice } from '../ui/page';
import { hace, numero } from '../ui/format';
import { rutaSeccion } from '../layout/secciones';
import { useAuth } from '../../auth/AuthProvider';
import { BentoCardAsync, BentoGrid, BentoSkeleton, ContadorAnimado } from '../../../components/ui/Bento';
import type { MiniMapPoint } from '../../../components/ui/MiniMapaDestinos';

const MiniMapaDestinos = lazy(() =>
  import('../../../components/ui/MiniMapaDestinos').then((m) => ({ default: m.MiniMapaDestinos })),
);

const MAX_PENDIENTES = 5;

/** Donut of verification states (SVG ring segments + accessible legend with counts and percentages). */
function EstadoDonut({ conteo }: { conteo: Record<EstadoVerificacion, number> }) {
  const total = ESTADOS.reduce((a, e) => a + conteo[e], 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  // each segment starts where the previous ones end
  const segmentos = ESTADOS.filter((e) => conteo[e] > 0).map((e, i, lista) => ({
    estado: e,
    largo: (conteo[e] / total) * C,
    inicio: lista.slice(0, i).reduce((a, prev) => a + (conteo[prev] / total) * C, 0),
  }));
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  return (
    <div className="gx-donut">
      <div className="gx-donut__chart">
        <svg viewBox="0 0 128 128" aria-hidden="true" focusable="false">
          <circle className="gx-donut__track" cx="64" cy="64" r={R} />
          {segmentos.map((g) => (
            <circle
              key={g.estado}
              className={`gx-donut__seg gx-donut__seg--${g.estado}`}
              cx="64"
              cy="64"
              r={R}
              strokeDasharray={`${g.largo} ${C - g.largo}`}
              strokeDashoffset={-g.inicio}
            />
          ))}
        </svg>
        <span className="gx-donut__center">
          <strong>{numero(total)}</strong>
          <span>registros</span>
        </span>
      </div>
      <table className="gx-donut__legend">
        <caption className="visually-hidden">Registros activos por estado de verificación</caption>
        <thead className="visually-hidden">
          <tr>
            <th scope="col">Estado</th>
            <th scope="col">Registros</th>
            <th scope="col">Porcentaje</th>
          </tr>
        </thead>
        <tbody>
          {ESTADOS.map((e) => (
            <tr key={e}>
              <th scope="row">
                <span className={`gx-donut__dot gx-donut__seg--${e}`} aria-hidden="true" />
                {ESTADO_LABEL[e]}
              </th>
              <td className="gx-donut__n">{conteo[e]}</td>
              <td className="gx-donut__pct">{pct(conteo[e])}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bars({ items }: { items: Array<{ label: string; value: number; to: string }> }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="gx-bars">
      {items.map((i) => (
        <li key={i.label}>
          <Link to={i.to} className="gx-bars__row">
            <span className="gx-bars__label">{i.label}</span>
            <span className="gx-bars__track" aria-hidden="true">
              <span className="gx-bars__fill" style={{ width: `${(i.value / max) * 100}%` }} />
            </span>
            <span className="gx-bars__value">{i.value}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const ACT_ICON: Record<string, LucideIcon> = {
  municipio: Building2,
  nodo: MapPin,
  destino: Mountain,
  conexion: Waypoints,
  medio: Sailboat,
  foto: ImagePlus,
  verificacion: ShieldCheck,
  datos: Activity,
};
const TIPO_ICON: Record<string, LucideIcon> = { nodo: MapPin, destino: Mountain, conexion: Waypoints };

export function Dashboard() {
  const s = useGestion();
  const { user } = useAuth();
  const activos = <T extends { archivadoEn: string | null }>(l: T[]) => l.filter((x) => !x.archivadoEn);
  const munActivos = s.municipios.filter((m) => !nodoById(s, m.nodoId)?.archivadoEn).length;
  const nodosNoMun = s.nodos.filter((n) => n.tipo !== 'municipality');
  const destinosActivos = activos(s.destinos);
  const conexionesActivas = activos(s.conexiones);
  const conteo = (l: Array<{ estadoVerificacion: EstadoVerificacion; archivadoEn: string | null }>) =>
    Object.fromEntries(
      ESTADOS.map((e) => [e, activos(l).filter((x) => x.estadoVerificacion === e).length]),
    ) as Record<EstadoVerificacion, number>;
  const conteoConexiones = conteo(s.conexiones);
  const conteoDestinos = conteo(s.destinos);
  const conteoTotal = Object.fromEntries(
    ESTADOS.map((e) => [e, conteoConexiones[e] + conteoDestinos[e]]),
  ) as Record<EstadoVerificacion, number>;
  const pendientes = [...conexionesActivas, ...destinosActivos].filter(
    (x) => x.estadoVerificacion === 'pending',
  ).length;
  const enRevision = [...conexionesActivas, ...destinosActivos].filter(
    (x) => x.estadoVerificacion === 'in_review',
  ).length;
  const ubic = { gps: 0, aproximada: 0, sin: 0 };
  s.nodos.forEach((n) => (ubic[estadoUbicacion(n)] += 1));
  const conFoto = destinosActivos.filter((d) => fotoPrincipal(s, d.nodoId)).length;
  const conCoordenadas = destinosActivos.filter((d) => {
    const n = nodoById(s, d.nodoId);
    return n?.latitud != null && n?.longitud != null;
  }).length;

  const pendientesLista = useMemo(
    () => [
      ...conexionesActivas
        .filter((c) => c.estadoVerificacion === 'pending')
        .map((c) => ({
          id: c.id,
          nombre: etiquetaConexion(s, c),
          tipo: 'Conexión',
          to: `${rutaSeccion('conexiones')}?ver=${c.id}`,
        })),
      ...destinosActivos
        .filter((d) => d.estadoVerificacion === 'pending')
        .map((d) => ({
          id: d.id,
          nombre: nodoById(s, d.nodoId)?.nombre ?? '—',
          tipo: 'Destino',
          to: `${rutaSeccion('destinos')}?ver=${d.id}`,
        })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.conexiones, s.destinos, s.nodos],
  );
  const pendientesCorta = pendientesLista.slice(0, MAX_PENDIENTES);

  const puntos = useMemo<MiniMapPoint[]>(
    () =>
      s.nodos
        .filter((n) => !n.archivadoEn && n.latitud != null && n.longitud != null)
        .map((n) => ({
          id: n.id,
          nombre: n.nombre,
          latitud: n.latitud as number,
          longitud: n.longitud as number,
        })),
    [s.nodos],
  );

  const recientes = [
    ...s.nodos.map((n) => ({
      id: n.id,
      titulo: n.nombre,
      tipo: TIPO_NODO_LABEL[n.tipo],
      clase: 'nodo',
      creado: n.creadoEn,
      fecha: n.actualizadoEn,
      foto: fotoPrincipal(s, n.id),
      to: `${rutaSeccion('nodos')}?ver=${n.id}`,
      estado: null as EstadoVerificacion | null,
    })),
    ...s.destinos.map((d) => ({
      id: d.id,
      titulo: nodoById(s, d.nodoId)?.nombre ?? '—',
      tipo: 'Destino turístico',
      clase: 'destino',
      creado: d.creadoEn,
      fecha: d.actualizadoEn,
      foto: fotoPrincipal(s, d.nodoId),
      to: `${rutaSeccion('destinos')}?ver=${d.id}`,
      estado: d.estadoVerificacion,
    })),
    ...s.conexiones.map((c) => ({
      id: c.id,
      titulo: etiquetaConexion(s, c),
      tipo: 'Conexión',
      clase: 'conexion',
      creado: c.creadoEn,
      fecha: c.actualizadoEn,
      foto: undefined,
      to: `${rutaSeccion('conexiones')}?ver=${c.id}`,
      estado: c.estadoVerificacion,
    })),
  ]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 6);

  const nombre = user?.nombre?.trim() ?? '';
  const saludo = nombre ? `Hola, ${nombre}` : 'Bienvenido';
  const verificadosDestinos = destinosActivos.filter((d) => d.estadoVerificacion === 'verified').length;

  return (
    <div className="gx-section gx-dash">
      <DemoNotice />
      <BentoGrid>
        {/* Bienvenida grande en verde profundo con accesos rápidos */}
        <BentoCardAsync
          span={8}
          variante="welcome"
          eyebrow="Gestor de conectividad"
          titulo={saludo}
          empty={!user}
          emptyMessage="No hay datos de la cuenta."
          className="qc-k2-welcome-card"
        >
          <p className="qc-k2-welcome__text">
            Resumen general de la gestión de conectividad turística de Quibdó. Crea destinos,
            registra conexiones y revisa lo pendiente de verificar.
          </p>
          <div className="qc-k2-welcome__actions">
            <Link to={`${rutaSeccion('destinos')}?nuevo=1`} className="qc-k2-quick qc-k2-quick--primary">
              <Plus size={17} aria-hidden="true" />
              Nuevo destino
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link
              to={`${rutaSeccion('conexiones')}?nuevo=1`}
              className="qc-k2-quick qc-k2-quick--secondary"
            >
              <Waypoints size={17} aria-hidden="true" />
              Nueva conexión
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </BentoCardAsync>

        {/* Total de destinos */}
        <BentoCardAsync
          span={4}
          eyebrow="Catálogo"
          titulo="Total de destinos"
          accion={
            <Link to={rutaSeccion('destinos')} className="qc-k2-link">
              Ver <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          empty={s.destinos.length === 0}
          emptyMessage="Sin destinos registrados."
        >
          <p className="qc-k2-metric">
            <ContadorAnimado value={s.destinos.length} formato={numero} />
          </p>
          <p className="qc-k2-metric__hint">
            {destinosActivos.length} activos · {conFoto} con foto
          </p>
        </BentoCardAsync>

        {/* Total de conexiones */}
        <BentoCardAsync
          span={4}
          eyebrow="Grafo"
          titulo="Total de conexiones"
          accion={
            <Link to={rutaSeccion('conexiones')} className="qc-k2-link">
              Ver <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          empty={s.conexiones.length === 0}
          emptyMessage="Sin conexiones registradas."
        >
          <p className="qc-k2-metric">
            <ContadorAnimado value={s.conexiones.length} formato={numero} />
          </p>
          <p className="qc-k2-metric__hint">
            {s.conexiones.filter((c) => c.direccionalidad === 'UNDIRECTED').length} no dirigidas ·{' '}
            {s.conexiones.filter((c) => c.direccionalidad === 'DIRECTED').length} dirigidas
          </p>
        </BentoCardAsync>

        {/* Verificaciones pendientes (lista corta con enlace) */}
        <BentoCardAsync
          span={4}
          eyebrow="Calidad"
          titulo="Verificaciones pendientes"
          accion={
            <Link
              to={`${rutaSeccion('verificaciones')}?estado=pending`}
              className="qc-k2-link"
              aria-label="Ver verificaciones pendientes"
            >
              Ver <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          empty={pendientes === 0}
          emptyMessage="No hay registros pendientes de verificación."
        >
          <p className="qc-k2-metric qc-k2-metric--sm">
            <ContadorAnimado value={pendientes} formato={numero} />
          </p>
          <ul className="qc-k2-lista">
            {pendientesCorta.map((p) => (
              <li key={p.id}>
                <Link to={p.to}>
                  <span className="qc-k2-lista__nombre">{p.nombre}</span>
                  <span className="qc-k2-lista__meta">{p.tipo}</span>
                </Link>
              </li>
            ))}
          </ul>
          {pendientesLista.length > MAX_PENDIENTES && (
            <Link to={`${rutaSeccion('verificaciones')}?estado=pending`} className="qc-k2-link">
              Ver {pendientesLista.length - MAX_PENDIENTES} más <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
          <p className="qc-k2-metric__hint">{enRevision} en revisión</p>
        </BentoCardAsync>

        {/* Mini mapa de destinos con coordenadas (carga diferida) */}
        <BentoCardAsync
          span={8}
          eyebrow="Ubicación"
          titulo="Mapa de destinos"
          accion={
            <Link to={rutaSeccion('nodos')} className="qc-k2-link">
              Ver nodos <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          empty={puntos.length === 0}
          emptyMessage="No hay lugares con coordenadas registradas."
          skeletonBloque
          className="qc-k2-mapa-card"
        >
          <Suspense fallback={<BentoSkeleton bloque />}>
            <MiniMapaDestinos puntos={puntos} />
          </Suspense>
        </BentoCardAsync>

        {/* Calidad de datos (calculada) */}
        <BentoCardAsync
          span={4}
          eyebrow="Calidad de datos"
          titulo="Cobertura de datos"
          empty={s.destinos.length === 0}
          emptyMessage="Sin destinos para calcular la calidad."
        >
          <dl className="qc-k2-quality">
            <div>
              <dt>
                <MapPin size={15} aria-hidden="true" /> Con coordenadas
              </dt>
              <dd>
                <ContadorAnimado value={conCoordenadas} /> de {destinosActivos.length}
              </dd>
              <p className="qc-k2-quality__note">
                {destinosActivos.length - conCoordenadas} sin coordenadas
              </p>
              {destinosActivos.length > 0 && (
                <div className="qc-k2-meter" aria-hidden="true">
                  <span
                    style={{
                      width: `${Math.round((conCoordenadas / destinosActivos.length) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
            <div>
              <dt>
                <LayoutGrid size={15} aria-hidden="true" /> Con foto
              </dt>
              <dd>
                <ContadorAnimado value={conFoto} /> de {destinosActivos.length}
              </dd>
              <p className="qc-k2-quality__note">
                {destinosActivos.length - conFoto} sin foto principal
              </p>
              {destinosActivos.length > 0 && (
                <div className="qc-k2-meter" aria-hidden="true">
                  <span style={{ width: `${Math.round((conFoto / destinosActivos.length) * 100)}%` }} />
                </div>
              )}
            </div>
            <div>
              <dt>
                <ShieldCheck size={15} aria-hidden="true" /> Destinos verificados
              </dt>
              <dd>
                <ContadorAnimado value={verificadosDestinos} /> de {destinosActivos.length}
              </dd>
              <p className="qc-k2-quality__note">{pendientes} pendientes</p>
            </div>
          </dl>
        </BentoCardAsync>

        {/* Resumen de verificación */}
        <BentoCardAsync
          span={4}
          eyebrow="Verificación"
          titulo="Resumen de verificación"
          empty={ESTADOS.reduce((a, e) => a + conteoTotal[e], 0) === 0}
          emptyMessage="Sin registros para resumir."
          skeletonLineas={5}
        >
          <EstadoDonut conteo={conteoTotal} />
          <p className="gx-dash__split-links">
            <Link to={`${rutaSeccion('verificaciones')}?tipo=conexion`}>
              Conexiones <strong>{ESTADOS.reduce((a, e) => a + conteoConexiones[e], 0)}</strong>
            </Link>
            <Link to={`${rutaSeccion('verificaciones')}?tipo=destino`}>
              Destinos turísticos <strong>{ESTADOS.reduce((a, e) => a + conteoDestinos[e], 0)}</strong>
            </Link>
          </p>
        </BentoCardAsync>

        {/* Registros por tipo de nodo + ubicación */}
        <BentoCardAsync
          span={4}
          eyebrow="Nodos"
          titulo="Registros por tipo de nodo"
          empty={s.nodos.length === 0}
          emptyMessage="Sin nodos registrados."
        >
          <Bars
            items={TIPOS_NODO.map((t) => ({
              label: TIPO_NODO_LABEL[t],
              value: s.nodos.filter((n) => n.tipo === t).length,
              to: `${rutaSeccion('nodos')}?tipo=${t}`,
            }))}
          />
          <h3 className="gx-dash__minor">Ubicación de los nodos</h3>
          <ul className="gx-ubic">
            {[
              { label: 'Con precisión GPS', value: ubic.gps, to: `${rutaSeccion('nodos')}?ubicacion=gps`, key: 'gps' },
              { label: 'Aproximada', value: ubic.aproximada, to: `${rutaSeccion('nodos')}?ubicacion=aproximada`, key: 'aproximada' },
              { label: 'Sin ubicación', value: ubic.sin, to: `${rutaSeccion('nodos')}?ubicacion=sin`, key: 'sin' },
            ].map((u) => (
              <li key={u.key}>
                <Link to={u.to} className={`gx-ubic__item gx-ubic__item--${u.key}`}>
                  <strong>{u.value}</strong>
                  <span>{u.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="qc-k2-metric__hint">
            {munActivos} municipios activos · {nodosNoMun.length} lugares
          </p>
        </BentoCardAsync>

        {/* Acciones rápidas */}
        <BentoCardAsync
          span={4}
          eyebrow="Atajos"
          titulo="Acciones rápidas"
          accion={<Zap size={17} aria-hidden="true" />}
        >
          <ul className="gx-quick">
            {[
              { to: `${rutaSeccion('nodos')}?nuevo=1`, label: 'Registrar nodo', icon: MapPin },
              { to: `${rutaSeccion('destinos')}?nuevo=1`, label: 'Crear destino', icon: Mountain },
              { to: `${rutaSeccion('conexiones')}?nuevo=1`, label: 'Nueva conexión', icon: Waypoints },
              { to: `${rutaSeccion('galeria')}?nuevo=1`, label: 'Añadir fotografía', icon: ImagePlus },
              { to: `${rutaSeccion('verificaciones')}?estado=pending`, label: 'Revisar pendientes', icon: ShieldCheck },
              { to: `${rutaSeccion('municipios')}?nuevo=1`, label: 'Nuevo municipio', icon: Building2 },
            ].map((a) => (
              <li key={a.label}>
                <Link to={a.to} className="gx-quick__btn">
                  <span className="gx-quick__icon" aria-hidden="true">
                    <a.icon size={19} />
                  </span>
                  <span className="gx-quick__label">{a.label}</span>
                  <ArrowRight size={14} aria-hidden="true" className="gx-quick__go" />
                </Link>
              </li>
            ))}
          </ul>
        </BentoCardAsync>

        {/* Actividad reciente */}
        <BentoCardAsync
          span={6}
          eyebrow="Sesión"
          titulo="Actividad reciente"
          empty={s.actividad.length === 0}
          emptyMessage="Sin actividad en esta sesión."
        >
          <ol className="gx-activity">
            {s.actividad.slice(0, 7).map((a) => {
              const Icon = ACT_ICON[a.entidad] ?? Activity;
              return (
                <li key={a.id} className={`gx-activity__item gx-activity__item--${a.accion}`}>
                  <span className="gx-activity__icon" aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  <span className="gx-activity__text">{a.descripcion}</span>
                  <time className="gx-activity__time" dateTime={a.fecha}>
                    {hace(a.fecha)}
                  </time>
                </li>
              );
            })}
          </ol>
        </BentoCardAsync>

        {/* Últimos registros actualizados */}
        <BentoCardAsync
          span={6}
          eyebrow="Reciente"
          titulo="Últimos registros actualizados"
          empty={recientes.length === 0}
          emptyMessage="Sin registros todavía."
        >
          <ul className="gx-latest">
            {recientes.map((r) => {
              const Icon = TIPO_ICON[r.clase] ?? MapPin;
              return (
                <li key={r.id}>
                  <Link to={r.to} className="gx-latest__row">
                    <span className="gx-latest__thumb" aria-hidden="true">
                      {r.foto ? (
                        <img src={r.foto.ruta} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <Icon size={18} />
                      )}
                    </span>
                    <span className="gx-latest__main">
                      <span className="gx-latest__title">{r.titulo}</span>
                      <span className="gx-cell-sub">
                        {r.tipo} · {r.creado === r.fecha ? 'Registrado' : 'Actualizado'}
                      </span>
                    </span>
                    {r.estado && <EstadoBadge estado={r.estado} />}
                    <span className="gx-latest__time">
                      <Clock size={13} aria-hidden="true" /> {hace(r.fecha)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </BentoCardAsync>
      </BentoGrid>
    </div>
  );
}
