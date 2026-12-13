import { useEffect, useState } from 'react';
import { Archive, ArrowLeftRight, ArrowRight, Eye, Map as MapIcon, Pencil, Plus, ShieldCheck, Waypoints } from 'lucide-react';
import { Link } from 'react-router';
import {
  DIRECTIONALITIES,
  allowedDirections,
  connectionLabel,
  connectionsService,
  findDirection,
  nodeHint,
  type ConnectionDetailDto,
  type ConnectionFilters,
  type Directionality,
  type TransportModeDto,
} from '../../connections/api';
import { pageCount, positiveInt, useApiQuery, type UiError } from '../../destinations/api';
import type { CatalogItemDto, MunicipalityDto, NodeDto } from '../../territorial-map/api/schemas';
import { DIRECCIONALIDAD_LABEL } from '../data/catalogs';
import { Modal } from '../ui/Modal';
import { ConfirmDialog, type ConfirmRequest } from '../ui/Confirm';
import { Button, FilterSelect, IconButton } from '../ui/controls';
import { DataTable, PAGE_SIZES, Pagination, type Column } from '../ui/DataTable';
import { Badge } from '../ui/Badge';
import { DetailList, EmptyState, SectionHead, Toolbar } from '../ui/page';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { fecha } from '../ui/format';
import { conErrores } from './destinos/shared';
import { EstadoApiBadge } from './destinos/EstadoApiBadge';
import { ConexionWizard } from './conexiones/ConexionWizard';
import { ConexionEditar } from './conexiones/ConexionEditar';
import { SentidosConexion } from './conexiones/SentidosConexion';
import { VerificacionConexion } from './conexiones/VerificacionConexion';
import { SENTIDO_CORTO, usePermisosConexiones, type PermisosConexiones } from './conexiones/shared';

type Catalogos = [TransportModeDto[], CatalogItemDto[], MunicipalityDto[], NodeDto[]];

export function DireccionalidadBadge({ d }: { d: Directionality }) {
  return (
    <Badge tone={d === 'DIRECTED' ? 'info' : 'brand'} dot={false}>
      {d === 'DIRECTED' ? <ArrowRight size={13} aria-hidden="true" /> : <ArrowLeftRight size={13} aria-hidden="true" />}
      {DIRECCIONALIDAD_LABEL[d]}
    </Badge>
  );
}

const isDirectionality = (v: string): v is Directionality => (DIRECTIONALITIES as readonly string[]).includes(v);

/**
 * Conexiones con el backend real. El listado (GET /connections) filtra y pagina en el
 * servidor por nodo (como origen, destino o cualquiera), municipio, direccionalidad, medio y
 * estado de verificación; solo incluye conexiones activas, ordenadas por identificador.
 * Archivar es lógico y el backend no permite reactivar.
 */
export function ConexionesSection() {
  const { get, patch } = useQueryState();
  const permisos = usePermisosConexiones();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const nodoId = positiveInt(get('nodo'));
  const extremo = get('extremo');
  const municipalityId = positiveInt(get('municipio'));
  const dirParam = get('direccionalidad');
  const directionality = isDirectionality(dirParam) ? dirParam : undefined;
  const transportModeId = positiveInt(get('medio'));
  const statusId = positiveInt(get('verificacion'));
  const page = positiveInt(get('pagina')) ?? 1;
  const sizeParam = Number(get('tamano'));
  const size = (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : 10;

  const catalogos = useApiQuery<Catalogos>('gx-catalogos-conexiones', (signal) =>
    Promise.all([connectionsService.transportModes(signal), connectionsService.verificationStatuses(signal), connectionsService.municipalities(signal), connectionsService.nodes(signal)]),
  );
  const [medios, estados, municipios, nodos] = catalogos.data ?? [[], [], [], []];

  const filtros: ConnectionFilters = {
    nodeId: extremo ? undefined : nodoId,
    originNodeId: extremo === 'origen' ? nodoId : undefined,
    destinationNodeId: extremo === 'destino' ? nodoId : undefined,
    municipalityId,
    directionality,
    transportModeId,
    verificationStatusId: statusId,
    limit: size,
    offset: (page - 1) * size,
  };
  const list = useApiQuery(JSON.stringify(filtros), (signal) => connectionsService.list(filtros, signal));
  const shown = list.data ?? list.previous;
  const rows = shown?.items ?? [];
  const total = list.data?.total ?? shown?.total ?? 0;
  const pages = pageCount(total, size);
  const filtered = Boolean(nodoId || municipalityId || directionality || transportModeId || statusId);

  // Si al archivar se vacía la última página, se vuelve a la anterior que exista.
  const lastPage = list.data ? pageCount(list.data.total, size) : null;
  useEffect(() => {
    if (lastPage !== null && page > lastPage) patch({ pagina: lastPage > 1 ? String(lastPage) : null });
  }, [lastPage, page, patch]);

  const setFilter = (changes: Record<string, string | null>) => patch({ ...changes, pagina: null });
  const verId = positiveInt(get('ver'));
  const editarId = positiveInt(get('editar'));

  function archivar(c: ConnectionDetailDto) {
    setConfirm({
      title: 'Archivar conexión',
      message: (
        <>
          <p>
            La conexión <strong>{connectionLabel(c)}</strong> quedará archivada: dejará de aparecer en las consultas y en el mapa. Sus nodos, sentidos, alternativas e historial de verificación se conservan.
          </p>
          <p className="gx-muted">No es una eliminación física, pero el backend no permite reactivarla desde la aplicación.</p>
        </>
      ),
      confirmLabel: 'Archivar',
      danger: true,
      action: () => conErrores(() => connectionsService.archive(c.id)),
      onDone: () => {
        patch({ ver: null });
        toast('Conexión archivada.');
        list.reload();
      },
    });
  }

  const nodoCell = (n: NodeDto) => (
    <div>
      <span className="gx-cell-strong">{n.name}</span>
      <span className="gx-cell-sub">{nodeHint(n)}</span>
    </div>
  );

  const columns: Column<ConnectionDetailDto>[] = [
    { key: 'origen', header: 'Origen', className: 'gx-col-node', cell: (c) => nodoCell(c.origin_node) },
    {
      key: 'flecha',
      header: '',
      className: 'gx-col-arrow',
      hideLabelOnMobile: true,
      cell: (c) => (c.directionality === 'DIRECTED' ? <ArrowRight size={16} aria-label="hacia" /> : <ArrowLeftRight size={16} aria-label="y" />),
    },
    { key: 'destino', header: 'Destino', className: 'gx-col-node', cell: (c) => nodoCell(c.destination_node) },
    { key: 'tipo', header: 'Direccionalidad', cell: (c) => <DireccionalidadBadge d={c.directionality} /> },
    {
      key: 'opciones',
      header: 'Alternativas por sentido',
      cell: (c) => (
        <ul className="gx-senses">
          {allowedDirections(c.directionality).map((s) => {
            const d = findDirection(c, s);
            return (
              <li key={s}>
                <span className="gx-senses__dir">{SENTIDO_CORTO[s]}:</span>{' '}
                {!d ? <span className="gx-muted">sin registrar</span> : d.transport_options.length ? d.transport_options.map((o) => o.transport_mode.name).join(', ') : <span className="gx-muted">sin alternativas</span>}
              </li>
            );
          })}
        </ul>
      ),
    },
    { key: 'ver', header: 'Verificación', cell: (c) => <EstadoApiBadge status={c.verification_status} /> },
    {
      key: 'acc',
      header: '',
      className: 'gx-actions-col',
      hideLabelOnMobile: true,
      cell: (c) => {
        const l = connectionLabel(c);
        return (
          <div className="gx-row-actions">
            <IconButton label={`Ver conexión ${l}`} onClick={() => patch({ ver: String(c.id) })}>
              <Eye size={17} aria-hidden="true" />
            </IconButton>
            {permisos.editar && catalogos.data && (
              <IconButton label={`Editar conexión ${l}`} onClick={() => patch({ editar: String(c.id) })}>
                <Pencil size={17} aria-hidden="true" />
              </IconButton>
            )}
            {permisos.archivar && (
              <IconButton label={`Archivar conexión ${l}`} tone="danger" onClick={() => archivar(c)}>
                <Archive size={17} aria-hidden="true" />
              </IconButton>
            )}
          </div>
        );
      },
    },
  ];

  const nodosOrdenados = [...nodos].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return (
    <div className="gx-section">
      <SectionHead
        description="Una conexión une un nodo de origen con uno de destino. Puede ser dirigida (solo ida) o no dirigida (ida y regreso en la misma conexión); cada sentido tiene sus propias alternativas de transporte con distancia, tiempo y costo."
        actions={
          permisos.crear && catalogos.data ? (
            <Button variant="primary" icon={<Plus size={17} aria-hidden="true" />} onClick={() => patch({ nuevo: '1' })}>
              Nueva conexión
            </Button>
          ) : undefined
        }
      />
      <Toolbar
        count={list.data ? `${total} ${total === 1 ? 'conexión' : 'conexiones'}${total > 1 ? ' · por identificador' : ''}` : 'Cargando…'}
        onClear={filtered ? () => setFilter({ nodo: null, extremo: null, municipio: null, direccionalidad: null, medio: null, verificacion: null }) : undefined}
      >
        <FilterSelect label="Filtrar por nodo" value={nodoId ? String(nodoId) : ''} onChange={(v) => setFilter({ nodo: v || null, extremo: v ? extremo || null : null })}>
          <option value="">Todos los nodos</option>
          {nodosOrdenados.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name} ({nodeHint(n)})
            </option>
          ))}
        </FilterSelect>
        {nodoId && (
          <FilterSelect label="El nodo actúa como" value={extremo === 'origen' || extremo === 'destino' ? extremo : ''} onChange={(v) => setFilter({ extremo: v || null })}>
            <option value="">Origen o destino</option>
            <option value="origen">Solo origen</option>
            <option value="destino">Solo destino</option>
          </FilterSelect>
        )}
        <FilterSelect label="Filtrar por municipio" value={municipalityId ? String(municipalityId) : ''} onChange={(v) => setFilter({ municipio: v || null })}>
          <option value="">Todos los municipios</option>
          {municipios.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filtrar por direccionalidad" value={directionality ?? ''} onChange={(v) => setFilter({ direccionalidad: v || null })}>
          <option value="">Toda direccionalidad</option>
          <option value="DIRECTED">Dirigidas</option>
          <option value="UNDIRECTED">No dirigidas</option>
        </FilterSelect>
        <FilterSelect label="Filtrar por medio de transporte" value={transportModeId ? String(transportModeId) : ''} onChange={(v) => setFilter({ medio: v || null })}>
          <option value="">Todos los medios</option>
          {medios.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.is_active ? '' : ' (inactivo)'}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filtrar por verificación" value={statusId ? String(statusId) : ''} onChange={(v) => setFilter({ verificacion: v || null })}>
          <option value="">Toda verificación</option>
          {estados.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </FilterSelect>
      </Toolbar>
      {list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !shown ? (
        <EmptyState title="Cargando conexiones…" />
      ) : (
        <div aria-busy={list.loading}>
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(c) => String(c.id)}
            caption="Conexiones"
            paginate={false}
            empty={filtered ? <EmptyState title="Ninguna conexión coincide con los filtros" text="Prueba con otros filtros o límpialos." /> : <EmptyState title="Aún no hay conexiones" />}
          />
          {total > 0 && (
            <Pagination
              page={Math.min(page, pages)}
              pages={pages}
              total={total}
              pageSize={size}
              unidad="conexiones"
              onPage={(p) => patch({ pagina: p > 1 ? String(p) : null })}
              onPageSize={(n) => patch({ tamano: n === 10 ? null : String(n), pagina: null })}
            />
          )}
        </div>
      )}
      {catalogos.error && !list.error && (
        <p className="gx-alert gx-alert--error" role="alert">
          No se pudieron cargar los catálogos (nodos, medios y estados): {catalogos.error.message}{' '}
          <button type="button" className="gx-link-btn" onClick={catalogos.reload}>
            Reintentar
          </button>
        </p>
      )}
      {permisos.crear && catalogos.data && get('nuevo') && (
        <ConexionWizard
          nodes={nodos}
          modes={medios}
          onClose={() => patch({ nuevo: null })}
          onSaved={(id) => {
            list.reload();
            patch({ nuevo: null, ver: String(id) });
          }}
        />
      )}
      {permisos.editar && catalogos.data && editarId && <EditLoader key={editarId} id={editarId} nodes={nodos} onClose={() => patch({ editar: null })} onSaved={list.reload} />}
      {verId && (
        <ConexionDetalle
          key={verId}
          id={verId}
          permisos={permisos}
          medios={medios}
          estados={estados}
          onClose={() => patch({ ver: null })}
          onEdit={() => patch({ ver: null, editar: String(verId) })}
          onArchive={archivar}
          onChanged={list.reload}
        />
      )}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function ErrorState({ error, onRetry }: { error: UiError; onRetry: () => void }) {
  return (
    <EmptyState
      title="No se pudieron cargar los datos"
      text={error.message}
      action={
        <Button variant="secondary" onClick={onRetry}>
          Reintentar
        </Button>
      }
    />
  );
}

/** Ventana que carga la conexión por id antes de mostrar su contenido. */
function LoadingModal({ title, error, onRetry, onClose }: { title: string; error?: UiError; onRetry: () => void; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} size="md" icon={<Waypoints size={20} aria-hidden="true" />} title={title}>
      {error ? (
        <p className="gx-alert gx-alert--error" role="alert">
          {error.message}{' '}
          {error.status !== 404 && (
            <button type="button" className="gx-link-btn" onClick={onRetry}>
              Reintentar
            </button>
          )}
        </p>
      ) : (
        <p className="gx-muted" role="status">
          Cargando conexión…
        </p>
      )}
    </Modal>
  );
}

function useConexion(id: number) {
  return useApiQuery(`gx-conexion-${id}`, (signal) => connectionsService.get(id, signal));
}

function EditLoader({ id, nodes, onClose, onSaved }: { id: number; nodes: NodeDto[]; onClose: () => void; onSaved: () => void }) {
  const q = useConexion(id);
  if (!q.data) return <LoadingModal title="Editar conexión" error={q.error} onRetry={q.reload} onClose={onClose} />;
  return <ConexionEditar conexion={q.data} nodes={nodes} onClose={onClose} onSaved={onSaved} />;
}

function ConexionDetalle({ id, permisos, medios, estados, onClose, onEdit, onArchive, onChanged }: {
  id: number;
  permisos: PermisosConexiones;
  medios: TransportModeDto[];
  estados: CatalogItemDto[];
  onClose: () => void;
  onEdit: () => void;
  onArchive: (c: ConnectionDetailDto) => void;
  onChanged: () => void;
}) {
  const q = useConexion(id);
  const historial = useApiQuery(permisos.verificar ? `gx-verif-conexion-${id}` : null, (signal) => connectionsService.verifications(id, signal));
  const [registrar, setRegistrar] = useState(false);
  const c = q.data;
  if (!c) return <LoadingModal title="Conexión" error={q.error} onRetry={q.reload} onClose={onClose} />;
  const cambio = () => {
    q.reload();
    onChanged();
  };

  return (
    <Modal
      open
      variant="drawer"
      onClose={onClose}
      icon={<Waypoints size={20} aria-hidden="true" />}
      title={connectionLabel(c)}
      description={
        <span className="gx-badges">
          <DireccionalidadBadge d={c.directionality} />
          <EstadoApiBadge status={c.verification_status} />
        </span>
      }
      footer={
        <>
          {permisos.archivar && (
            <Button variant="ghost" onClick={() => onArchive(c)} icon={<Archive size={16} aria-hidden="true" />}>
              Archivar
            </Button>
          )}
          {permisos.verificar && (
            <Button variant="secondary" onClick={() => setRegistrar(true)} disabled={estados.length === 0} icon={<ShieldCheck size={16} aria-hidden="true" />}>
              Verificar
            </Button>
          )}
          {permisos.editar && (
            <Button variant="primary" onClick={onEdit} disabled={medios.length === 0} icon={<Pencil size={16} aria-hidden="true" />}>
              Editar
            </Button>
          )}
        </>
      }
    >
      <DetailList
        items={[
          ['Origen', `${c.origin_node.name} · ${nodeHint(c.origin_node)}`],
          ['Destino', `${c.destination_node.name} · ${nodeHint(c.destination_node)}`],
          ['Direccionalidad', c.directionality === 'DIRECTED' ? 'Dirigida: solo de origen a destino' : 'No dirigida: ida y regreso en la misma conexión'],
        ]}
      />
      <p className="gx-field__hint">
        <MapIcon size={14} aria-hidden="true" />{' '}
        <Link to={`/mapa-turistico?nodo=${c.destination_node.id}`}>Ver {c.destination_node.name} en el mapa</Link>. El mapa no traza la conexión: el backend no registra su recorrido.
      </p>
      <h3 className="gx-subtitle">
        <Waypoints size={16} aria-hidden="true" /> Sentidos y alternativas de transporte
      </h3>
      <SentidosConexion conexion={c} modes={medios} permisos={permisos} onChanged={cambio} />
      {permisos.verificar && (
        <>
          <h3 className="gx-subtitle">
            <ShieldCheck size={16} aria-hidden="true" /> Verificaciones{historial.data ? ` (${historial.data.length})` : ''}
          </h3>
          {historial.error ? (
            <p className="gx-alert gx-alert--error" role="alert">
              {historial.error.message}{' '}
              <button type="button" className="gx-link-btn" onClick={historial.reload}>
                Reintentar
              </button>
            </p>
          ) : !historial.data ? (
            <p className="gx-muted" role="status">
              Cargando historial…
            </p>
          ) : historial.data.length === 0 ? (
            <p className="gx-muted">Sin verificaciones registradas. Su estado es el asignado al registrarla.</p>
          ) : (
            <ol className="gx-timeline">
              {historial.data.map((h) => (
                <li key={h.id}>
                  <EstadoApiBadge status={h.verification_status} />
                  <span className="gx-muted">{fecha(h.verified_at)}</span>
                  {h.verification_notes && <p>{h.verification_notes}</p>}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      {registrar && (
        <VerificacionConexion
          conexion={c}
          estados={estados}
          onClose={() => setRegistrar(false)}
          onDone={() => {
            cambio();
            historial.reload();
          }}
        />
      )}
    </Modal>
  );
}
