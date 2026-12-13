import { useId } from 'react';
import { Link } from 'react-router';
import { History, Mountain, ShieldCheck, Waypoints } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { GestionError, etiquetaConexion, gestionApi, municipioNombreDeNodo, nodoById, useGestion, verificacionesDe, type GestionState } from '../data/store';
import type { EstadoVerificacion, Verificacion } from '../data/types';
import { CATEGORIA_LABEL, ESTADO_DESC, ESTADO_LABEL, ESTADOS } from '../data/catalogs';
import { Modal } from '../ui/Modal';
import { Button, FilterSelect, IconButton, SearchBox, TextAreaField } from '../ui/controls';
import { DataTable, type Column } from '../ui/DataTable';
import { Badge, EstadoBadge, RegistroBadge } from '../ui/Badge';
import { DetailList, EmptyState, SectionHead, Toolbar } from '../ui/page';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { useFormState } from '../ui/useFormState';
import { coincide, fecha } from '../ui/format';
import { rutaSeccion } from '../layout/secciones';

interface Registro {
  entidad: Verificacion['entidad'];
  id: string;
  nombre: string;
  detalle: string;
  estado: EstadoVerificacion;
  archivado: boolean;
  historial: Verificacion[];
}

function registros(s: GestionState): Registro[] {
  return [
    ...s.conexiones.map((c) => ({
      entidad: 'conexion' as const,
      id: c.id,
      nombre: etiquetaConexion(s, c),
      detalle: `Conexión · ${municipioNombreDeNodo(s, nodoById(s, c.origenId))}`,
      estado: c.estadoVerificacion,
      archivado: Boolean(c.archivadoEn),
      historial: verificacionesDe(s, 'conexion', c.id),
    })),
    ...s.destinos.map((d) => {
      const n = nodoById(s, d.nodoId);
      return {
        entidad: 'destino' as const,
        id: d.id,
        nombre: n?.nombre ?? '—',
        detalle: `Destino ${CATEGORIA_LABEL[d.categoria].toLowerCase()} · ${municipioNombreDeNodo(s, n)}`,
        estado: d.estadoVerificacion,
        archivado: Boolean(d.archivadoEn),
        historial: verificacionesDe(s, 'destino', d.id),
      };
    }),
  ];
}

const nombreRegistro = (s: GestionState, entidad: Verificacion['entidad'], id: string) =>
  registros(s).find((r) => r.entidad === entidad && r.id === id)?.nombre ?? '—';

export function VerificacionesSection() {
  const s = useGestion();
  const { get, patch } = useQueryState();
  const q = get('q');
  const tipo = get('tipo');
  const estado = get('estado');
  const all = registros(s);
  const base = all.filter((r) => coincide(r.nombre, q) && (!tipo || r.entidad === tipo));
  const rows = base.filter((r) => !estado || r.estado === estado);
  const filtered = Boolean(q || tipo || estado);
  const find = (id: string) => all.find((r) => r.id === id);
  const registrar = get('registrar') ? find(get('registrar')) : undefined;
  const historial = get('historial') ? find(get('historial')) : undefined;

  const columns: Column<Registro>[] = [
    {
      key: 'nombre',
      header: 'Registro',
      sort: (r) => r.nombre,
      hideLabelOnMobile: true,
      cell: (r) => (
        <div className="gx-cell-main">
          <span className="gx-cell-icon" aria-hidden="true">
            {r.entidad === 'conexion' ? <Waypoints size={17} /> : <Mountain size={17} />}
          </span>
          <div>
            <Link className="gx-cell-title" to={`${rutaSeccion(r.entidad === 'conexion' ? 'conexiones' : 'destinos')}?ver=${r.id}`}>
              {r.nombre}
            </Link>
            <span className="gx-cell-sub">{r.detalle}</span>
          </div>
        </div>
      ),
    },
    { key: 'estado', header: 'Estado actual', sort: (r) => ESTADOS.indexOf(r.estado), cell: (r) => <EstadoBadge estado={r.estado} /> },
    {
      key: 'ultima',
      header: 'Última verificación',
      sort: (r) => r.historial[0]?.verificadoEn ?? '',
      cell: (r) => (r.historial[0] ? fecha(r.historial[0].verificadoEn) : <span className="gx-muted">Nunca</span>),
    },
    { key: 'n', header: 'Registros', className: 'gx-num', sort: (r) => r.historial.length, cell: (r) => r.historial.length },
    { key: 'reg', header: 'Estado', cell: (r) => <RegistroBadge archivado={r.archivado} /> },
    {
      key: 'acc',
      header: '',
      className: 'gx-actions-col',
      hideLabelOnMobile: true,
      cell: (r) => (
        <div className="gx-row-actions">
          <IconButton label={`Ver historial de ${r.nombre}`} onClick={() => patch({ historial: r.id })}>
            <History size={17} aria-hidden="true" />
          </IconButton>
          <Button size="sm" variant="secondary" icon={<ShieldCheck size={15} aria-hidden="true" />} onClick={() => patch({ registrar: r.id })} aria-label={`Registrar verificación de ${r.nombre}`}>
            Verificar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="gx-section">
      <SectionHead description="Cada verificación queda en el historial del registro y actualiza su estado actual. Las verificaciones de conexiones aplican a la conexión completa, no a un sentido u opción." />
      <ul className="gx-statefilter" aria-label="Filtrar por estado">
        {ESTADOS.map((e) => {
          const n = base.filter((r) => r.estado === e).length;
          return (
            <li key={e}>
              <button type="button" className={`gx-statefilter__btn gx-statefilter__btn--${e} ${estado === e ? 'is-on' : ''}`} aria-pressed={estado === e} onClick={() => patch({ estado: estado === e ? null : e })}>
                <span className="gx-statefilter__n">{n}</span>
                <span className="gx-statefilter__label">{ESTADO_LABEL[e]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Toolbar count={`${rows.length} de ${all.length} registros`} onClear={filtered ? () => patch({ q: null, tipo: null, estado: null }) : undefined}>
        <SearchBox value={q} onChange={(v) => patch({ q: v || null })} placeholder="Buscar conexión o destino" label="Buscar registros a verificar" />
        <FilterSelect label="Filtrar por tipo de registro" value={tipo} onChange={(v) => patch({ tipo: v || null })}>
          <option value="">Conexiones y destinos</option>
          <option value="conexion">Conexiones</option>
          <option value="destino">Destinos</option>
        </FilterSelect>
        <FilterSelect label="Filtrar por estado" value={estado} onChange={(v) => patch({ estado: v || null })}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {ESTADO_LABEL[e]}
            </option>
          ))}
        </FilterSelect>
      </Toolbar>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(r) => `${r.entidad}-${r.id}`}
        caption="Verificaciones"
        resetKey={`${q}|${tipo}|${estado}`}
        rowClassName={(r) => (r.archivado ? 'is-archived' : '')}
        empty={<EmptyState title="Ningún registro coincide" text={filtered ? 'Prueba con otro filtro.' : undefined} />}
      />
      {registrar && <VerificacionForm entidad={registrar.entidad} registroId={registrar.id} onClose={() => patch({ registrar: null })} />}
      {historial && (
        <Modal
          open
          variant="drawer"
          onClose={() => patch({ historial: null })}
          icon={<History size={20} aria-hidden="true" />}
          title={historial.nombre}
          description={
            <span className="gx-badges">
              <Badge tone="neutral" dot={false}>
                {historial.entidad === 'conexion' ? 'Conexión' : 'Destino'}
              </Badge>
              <EstadoBadge estado={historial.estado} />
            </span>
          }
          footer={
            <Button variant="primary" icon={<ShieldCheck size={16} aria-hidden="true" />} onClick={() => patch({ historial: null, registrar: historial.id })}>
              Registrar verificación
            </Button>
          }
        >
          <DetailList items={[['Detalle', historial.detalle], ['Estado actual', ESTADO_LABEL[historial.estado]], ['Verificaciones registradas', historial.historial.length]]} />
          <h3 className="gx-subtitle">Historial</h3>
          {historial.historial.length === 0 ? (
            <p className="gx-muted">Este registro aún no tiene verificaciones. Su estado es el asignado al crearlo.</p>
          ) : (
            <ol className="gx-timeline">
              {historial.historial.map((h) => (
                <li key={h.id}>
                  <EstadoBadge estado={h.estado} />
                  <span className="gx-muted">
                    {fecha(h.verificadoEn)}
                    {h.verificadoPor ? ` · ${h.verificadoPor}` : ''}
                  </span>
                  {h.notas && <p>{h.notas}</p>}
                </li>
              ))}
            </ol>
          )}
        </Modal>
      )}
    </div>
  );
}

/** Registers a verification of a whole connection or destination. */
export function VerificacionForm({ entidad, registroId, onClose }: { entidad: Verificacion['entidad']; registroId: string; onClose: () => void }) {
  const s = useGestion();
  const { user } = useAuth();
  const toast = useToast();
  const formId = useId();
  const actual = entidad === 'conexion' ? s.conexiones.find((c) => c.id === registroId)?.estadoVerificacion : s.destinos.find((d) => d.id === registroId)?.estadoVerificacion;
  const f = useFormState({ estado: '' as EstadoVerificacion | '', notas: '' });
  const verificador = user ? `${user.nombre} ${user.apellido}` : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await f.submit(async (d) => {
      if (!d.estado) {
        throw new GestionError('Revisa los campos marcados.', { estado: 'Selecciona el resultado de la verificación.' });
      }
      await gestionApi.registrarVerificacion(entidad, registroId, d.estado, d.notas, verificador);
    });
    if (ok) {
      toast('Verificación registrada.');
      onClose();
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={f.busy}
      size="md"
      icon={<ShieldCheck size={20} aria-hidden="true" />}
      title="Registrar verificación"
      description={`${entidad === 'conexion' ? 'Conexión' : 'Destino'}: ${nombreRegistro(s, entidad, registroId)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={f.busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={f.busy}>
            Registrar verificación
          </Button>
        </>
      }
    >
      <form id={formId} className="gx-form" noValidate onSubmit={onSubmit}>
        {f.formError && (
          <p className="gx-alert gx-alert--error" role="alert">
            {f.formError}
          </p>
        )}
        {actual && (
          <p className="gx-field__hint">
            Estado actual: <EstadoBadge estado={actual} /> · se actualizará con el resultado que registres.
          </p>
        )}
        <fieldset className="gx-choice" aria-invalid={f.errors.estado ? true : undefined} aria-describedby={f.errors.estado ? `${formId}-e` : undefined}>
          <legend className="gx-field__label">
            Resultado <span className="gx-req" aria-hidden="true">*</span>
          </legend>
          <div className="gx-choice__list">
            {ESTADOS.map((e) => (
              <label key={e} className={`gx-choice__row ${f.values.estado === e ? 'is-on' : ''}`}>
                <input type="radio" name="estado" value={e} checked={f.values.estado === e} onChange={() => f.set('estado', e)} className="gx-radio" />
                <span>
                  <EstadoBadge estado={e} />
                  <span className="gx-choice__desc">{ESTADO_DESC[e]}</span>
                </span>
              </label>
            ))}
          </div>
          {f.errors.estado && (
            <p id={`${formId}-e`} className="gx-field__error">
              {f.errors.estado}
            </p>
          )}
        </fieldset>
        <TextAreaField label="Notas de verificación" rows={4} maxLength={2000} value={f.values.notas} onChange={(e) => f.set('notas', e.target.value)} error={f.errors.notas} hint="Fuente consultada, evidencia o motivo del resultado." />
        <p className="gx-field__hint">Verificado por: {verificador ?? 'Sin dato registrado'} · Fecha: se registra al guardar.</p>
      </form>
    </Modal>
  );
}
