import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import type { AdminUser, AuditEvent, CatalogItem, CatalogKind } from '../../types/superadmin';
import type { Rol } from '../auth/types';
import { AdminLayout } from './AdminLayout';
import { BentoCardAsync, BentoGrid, ContadorAnimado } from '../../components/ui/Bento';
import { superadminMock, ROLE_LABELS } from './superadminMock';
import { useConsulta } from '../../hooks/useConsulta';
import { useAuth } from '../auth/AuthProvider';
import { useGestion } from '../gestion/data/store';
import { adminLinks } from '../../config/navigationRoles';
import { puedeAcceder, type Acceso } from '../auth/access';

const MAX_ACTIVIDAD = 5;

const CATALOGOS: { kind: CatalogKind; titulo: string }[] = [
  { kind: 'categorias', titulo: 'Categorías de destino' },
  { kind: 'medios', titulo: 'Medios de transporte' },
  { kind: 'estadosVerificacion', titulo: 'Estados de verificación' },
  { kind: 'tiposFuente', titulo: 'Tipos de fuente' },
  { kind: 'departamentos', titulo: 'Departamentos' },
  { kind: 'municipios', titulo: 'Municipios' },
];

/** Enlaces del gestor con el mismo control de acceso existente (sin cambiar permisos). */
const ACCESOS_GESTOR: Array<{ to: string; label: string; acceso?: Acceso }> = adminLinks.map((l) => ({
  to: l.to,
  label: l.label,
  acceso: l.acceso,
}));

export function SuperadminResumenPage() {
  const { user, estado: estadoSesion, error: errorSesion } = useAuth();
  const gestion = useGestion();

  // --- Usuarios (servicio simulado) ---
  const usuarios = useConsulta<AdminUser[]>(
    () => superadminMock.listUsers(),
    'No se pudieron cargar los usuarios.',
  );
  const listaUsuarios = useMemo(() => usuarios.data ?? [], [usuarios.data]);
  const totalUsuarios = listaUsuarios.length;
  const activos = listaUsuarios.filter((u) => u.habilitado).length;
  const sinVerificar = listaUsuarios.filter((u) => !u.correoVerificado).length;
  const porRol = useMemo(() => {
    const conteo = new Map<Rol, number>();
    for (const u of listaUsuarios) conteo.set(u.rol, (conteo.get(u.rol) ?? 0) + 1);
    return [...conteo.entries()].map(([rol, n]) => ({ rol, n }));
  }, [listaUsuarios]);

  // --- Actividad reciente de auditoría ---
  const auditoria = useConsulta<AuditEvent[]>(
    () => superadminMock.listAudit(),
    'No se pudo cargar la auditoría.',
  );
  const actividadReciente = useMemo(() => {
    const eventos = [...(auditoria.data ?? [])].sort((a, b) =>
      b.fechaEvento.localeCompare(a.fechaEvento),
    );
    return eventos.slice(0, MAX_ACTIVIDAD);
  }, [auditoria.data]);

  // --- Catálogos ---
  const catalogos = useConsulta<Record<CatalogKind, CatalogItem[]>>(
    () => superadminMock.listCatalogs(),
    'No se pudieron cargar los catálogos.',
  );
  const catalogosPorTipo = useMemo(() => {
    const registros = catalogos.data;
    if (!registros) return [];
    return CATALOGOS.map(({ kind, titulo }) => ({ kind, titulo, total: (registros[kind] ?? []).length }));
  }, [catalogos.data]);
  const totalCatalogos = catalogosPorTipo.reduce((acc, c) => acc + c.total, 0);
  const catalogosConRegistros = catalogosPorTipo.filter((c) => c.total > 0).length;

  // --- Resumen de la red (mismo store que el panel del gestor) ---
  const nodos = useMemo(() => gestion.nodos.filter((n) => !n.archivadoEn), [gestion.nodos]);
  const destinos = useMemo(() => gestion.destinos.filter((d) => !d.archivadoEn), [gestion.destinos]);
  const conexiones = useMemo(
    () => gestion.conexiones.filter((c) => !c.archivadoEn),
    [gestion.conexiones],
  );
  const nodoPorId = useMemo(() => new Map(nodos.map((n) => [n.id, n])), [nodos]);
  const conCoordenadas = destinos.filter((d) => {
    const n = nodoPorId.get(d.nodoId);
    return n?.latitud != null && n?.longitud != null;
  }).length;
  const conFoto = destinos.filter((d) => gestion.fotos.some((f) => f.nodoId === d.nodoId && f.principal)).length;
  const pendientes =
    destinos.filter((d) => d.estadoVerificacion === 'pending').length +
    conexiones.filter((c) => c.estadoVerificacion === 'pending').length;
  const dirigidas = conexiones.filter((c) => c.direccionalidad === 'DIRECTED').length;
  const noDirigidas = conexiones.length - dirigidas;

  // --- Accesos del gestor (mismos permisos; no se cambia nada) ---
  const accesosGestor = ACCESOS_GESTOR.filter((l) => !l.acceso || puedeAcceder(user, l.acceso));
  const errorSesionMsg = estadoSesion === 'error' ? errorSesion || 'No se pudo cargar la sesión.' : '';

  return (
    <AdminLayout titulo="Resumen">
      <p className="qc-alert qc-alert--info qc-k2-note">
        Datos de ejemplo; nada se persiste. Cifras calculadas desde los servicios simulados; no hay
        cifras inventadas.
      </p>
      <BentoGrid>
        {/* Usuarios: total, activos, sin verificar */}
        <BentoCardAsync
          span={4}
          eyebrow="Cuentas"
          titulo="Usuarios"
          accion={
            <Link to="/panel/superadmin/usuarios" className="qc-k2-link">
              Ver usuarios <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          loading={usuarios.loading}
          error={usuarios.error}
          empty={totalUsuarios === 0}
          emptyMessage="Sin usuarios registrados."
          onReintentar={usuarios.recargar}
          skeletonLineas={4}
        >
          <div className="qc-k2-stats">
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={totalUsuarios} />
              </p>
              <p className="qc-k2-stat__label">Total</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={activos} />
              </p>
              <p className="qc-k2-stat__label">Activos</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={sinVerificar} />
              </p>
              <p className="qc-k2-stat__label">Sin verificar</p>
            </div>
          </div>
          {porRol.length > 0 && (
            <ul className="qc-k2-chips">
              {porRol.map((r) => (
                <li key={r.rol}>
                  <span>{ROLE_LABELS[r.rol]}</span>
                  <strong>{r.n}</strong>
                </li>
              ))}
            </ul>
          )}
        </BentoCardAsync>

        {/* Actividad reciente de auditoría */}
        <BentoCardAsync
          span={8}
          eyebrow="Auditoría"
          titulo="Actividad reciente"
          accion={
            <Link to="/panel/superadmin/auditoria" className="qc-k2-link">
              Ver auditoría <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          loading={auditoria.loading}
          error={auditoria.error}
          empty={actividadReciente.length === 0}
          emptyMessage="Sin eventos de auditoría registrados."
          onReintentar={auditoria.recargar}
          skeletonLineas={5}
        >
          <ul className="qc-k2-activity">
            {actividadReciente.map((e) => (
              <li key={e.id}>
                <span className="qc-k2-activity__icon" aria-hidden="true">
                  <ShieldCheck size={15} />
                </span>
                <div className="qc-k2-activity__body">
                  <p className="qc-k2-activity__titulo">
                    <strong>{e.usuario}</strong> {e.accion}
                  </p>
                  <p className="qc-k2-activity__meta">
                    {e.entidad}
                    {e.registroId ? ` · ${e.registroId}` : ''} ·{' '}
                    {new Date(e.fechaEvento).toLocaleString('es-CO')}
                  </p>
                  {e.detalle && <p className="qc-k2-activity__detalle">{e.detalle}</p>}
                </div>
              </li>
            ))}
          </ul>
        </BentoCardAsync>

        {/* Catálogos */}
        <BentoCardAsync
          span={4}
          eyebrow="Sistema"
          titulo="Catálogos"
          accion={
            <Link to="/panel/superadmin/catalogos" className="qc-k2-link">
              Editar <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          loading={catalogos.loading}
          error={catalogos.error}
          empty={totalCatalogos === 0}
          emptyMessage="Sin registros en los catálogos."
          onReintentar={catalogos.recargar}
          skeletonLineas={5}
        >
          <p className="qc-k2-metric qc-k2-metric--sm">
            <ContadorAnimado value={totalCatalogos} />
          </p>
          <p className="qc-k2-metric__hint">
            registro{totalCatalogos === 1 ? '' : 's'} en {catalogosConRegistros} de {CATALOGOS.length}{' '}
            catálogos
          </p>
          <ul className="qc-k2-lista qc-k2-lista--compact">
            {catalogosPorTipo.map((c) => (
              <li key={c.kind}>
                <Link to="/panel/superadmin/catalogos">
                  <span className="qc-k2-lista__nombre">{c.titulo}</span>
                  <span className="qc-k2-lista__meta">{c.total}</span>
                </Link>
              </li>
            ))}
          </ul>
        </BentoCardAsync>

        {/* Resumen de la red */}
        <BentoCardAsync
          span={8}
          eyebrow="Conectividad"
          titulo="Resumen de la red"
          accion={
            <Link to="/admin/gestion-conectividad" className="qc-k2-link">
              Abrir gestión <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
          empty={destinos.length === 0 && conexiones.length === 0}
          emptyMessage="Sin destinos ni conexiones registradas."
        >
          <div className="qc-k2-stats qc-k2-stats--wide">
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={destinos.length} />
              </p>
              <p className="qc-k2-stat__label">Destinos</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={conexiones.length} />
              </p>
              <p className="qc-k2-stat__label">Conexiones</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={dirigidas} />
              </p>
              <p className="qc-k2-stat__label">Dirigidas</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={noDirigidas} />
              </p>
              <p className="qc-k2-stat__label">No dirigidas</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={pendientes} />
              </p>
              <p className="qc-k2-stat__label">Pendientes</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={conCoordenadas} />
              </p>
              <p className="qc-k2-stat__label">Con coordenadas</p>
            </div>
            <div className="qc-k2-stat">
              <p className="qc-k2-stat__value">
                <ContadorAnimado value={conFoto} />
              </p>
              <p className="qc-k2-stat__label">Con foto</p>
            </div>
          </div>
        </BentoCardAsync>

        {/* Accesos del gestor */}
        <BentoCardAsync
          span={4}
          eyebrow="Gestor de conectividad"
          titulo="Accesos del gestor"
          loading={estadoSesion === 'inicializando'}
          error={errorSesionMsg}
          empty={accesosGestor.length === 0}
          emptyMessage="No hay accesos disponibles para tu perfil."
          skeletonLineas={4}
        >
          <ul className="qc-k2-accesos">
            {accesosGestor.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>
                  <span>{l.label}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="qc-k2-metric__hint">
            <Users size={14} aria-hidden="true" /> {ROLE_LABELS.gestor_conectividad}
          </p>
        </BentoCardAsync>
      </BentoGrid>
    </AdminLayout>
  );
}
