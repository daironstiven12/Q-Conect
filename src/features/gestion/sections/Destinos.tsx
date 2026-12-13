import { useEffect, useState } from 'react';
import { Eye, Images, Mountain, Pencil, Plus, ShieldCheck, Archive } from 'lucide-react';
import { destinationsService, municipalityName, pageCount, positiveInt, primaryPhoto, textOrNoData, useApiQuery, type UiError } from '../../destinations/api';
import { CategoryIcon } from '../../territorial-map/components/categoryVisuals';
import type { CatalogItemDto, MunicipalityDto, TouristDestinationDto } from '../../territorial-map/api/schemas';
import { Modal } from '../ui/Modal';
import { ConfirmDialog, type ConfirmRequest } from '../ui/Confirm';
import { Button, FilterSelect, IconButton, SearchBox } from '../ui/controls';
import { DataTable, PAGE_SIZES, Pagination, type Column } from '../ui/DataTable';
import { Badge } from '../ui/Badge';
import { DetailList, EmptyState, SectionHead, Toolbar } from '../ui/page';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { Lightbox } from '../ui/Lightbox';
import { coord, fecha } from '../ui/format';
import { DestinoForm, NodoResumen } from './destinos/DestinoForm';
import { NodePhotos } from './destinos/NodePhotos';
import { VerificacionDestino } from './destinos/VerificacionDestino';
import { conErrores, useDebounced, usePermisosDestinos, type PermisosDestinos } from './destinos/shared';
import { EstadoApiBadge } from './destinos/EstadoApiBadge';

type Catalogos = [CatalogItemDto[], CatalogItemDto[], MunicipalityDto[]];

/**
 * Destinos turísticos con el backend real. El listado (GET /tourist-destinations) filtra y
 * pagina en el servidor por nombre, categoría, municipio y estado de verificación; solo
 * incluye perfiles activos, ordenados por nombre. Archivar es lógico y no se puede deshacer.
 */
export function DestinosSection() {
  const { get, patch } = useQueryState();
  const permisos = usePermisosDestinos();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const q = get('q');
  const name = useDebounced(q.trim(), 350);
  const categoryId = positiveInt(get('categoria'));
  const municipalityId = positiveInt(get('municipio'));
  const statusId = positiveInt(get('verificacion'));
  const page = positiveInt(get('pagina')) ?? 1;
  const sizeParam = Number(get('tamano'));
  const size = (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : 10;

  const catalogos = useApiQuery<Catalogos>('gx-catalogos-destinos', (signal) =>
    Promise.all([destinationsService.categories(signal), destinationsService.verificationStatuses(signal), destinationsService.municipalities(signal)]),
  );
  const [categorias, estados, municipios] = catalogos.data ?? [[], [], []];

  // Mientras se escribe no se consulta: solo al terminar la pausa, con el texto final.
  const typing = q.trim() !== name;
  const list = useApiQuery(typing ? null : JSON.stringify([name, categoryId, municipalityId, statusId, page, size]), (signal) =>
    destinationsService.list({ name, categoryId, municipalityId, verificationStatusId: statusId, limit: size, offset: (page - 1) * size }, signal),
  );
  const shown = list.data ?? list.previous;
  const rows = shown?.items ?? [];
  const total = list.data?.total ?? shown?.total ?? 0;
  const pages = pageCount(total, size);
  const filtered = Boolean(q || categoryId || municipalityId || statusId);

  // Si al archivar se vacía la última página, se vuelve a la anterior que exista.
  const lastPage = list.data ? pageCount(list.data.total, size) : null;
  useEffect(() => {
    if (lastPage !== null && page > lastPage) patch({ pagina: lastPage > 1 ? String(lastPage) : null });
  }, [lastPage, page, patch]);

  const setFilter = (changes: Record<string, string | null>) => patch({ ...changes, pagina: null });
  const verId = positiveInt(get('ver'));
  const editarId = positiveInt(get('editar'));
  const fotosId = positiveInt(get('fotos'));

  function archivar(d: TouristDestinationDto) {
    setConfirm({
      title: `Archivar «${d.node.name}»`,
      message: (
        <>
          <p>El perfil turístico quedará archivado y dejará de aparecer en los listados. El nodo y sus fotografías se conservan.</p>
          <p className="gx-muted">El backend no permite reactivarlo ni registrar otro perfil turístico para este nodo.</p>
        </>
      ),
      confirmLabel: 'Archivar',
      danger: true,
      action: () => conErrores(() => destinationsService.archive(d.id)),
      onDone: () => {
        patch({ ver: null });
        toast('Destino archivado.');
        list.reload();
      },
    });
  }

  const columns: Column<TouristDestinationDto>[] = [
    {
      key: 'nombre',
      header: 'Destino',
      hideLabelOnMobile: true,
      cell: (d) => {
        const f = primaryPhoto(d.photos);
        return (
          <div className="gx-cell-main">
            <span className="gx-thumb">{f ? <img src={destinationsService.photoUrl(f)} alt="" loading="lazy" /> : <Mountain size={18} aria-hidden="true" />}</span>
            <div>
              <button type="button" className="gx-cell-title" onClick={() => patch({ ver: String(d.id) })}>
                {d.node.name}
              </button>
              <span className="gx-cell-sub">{municipalityName(d.node) ?? 'Sin municipio registrado'}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'cat',
      header: 'Categoría',
      cell: (d) => (
        <span className="gx-cat">
          <CategoryIcon code={d.category.code} size={15} />
          {d.category.name}
        </span>
      ),
    },
    { key: 'desc', header: 'Descripción', className: 'gx-col-desc', cell: (d) => (d.description ? <span className="gx-clamp">{d.description}</span> : <span className="gx-muted">Sin descripción</span>) },
    { key: 'ver', header: 'Verificación', cell: (d) => <EstadoApiBadge status={d.verification_status} /> },
    {
      key: 'acc',
      header: '',
      className: 'gx-actions-col',
      hideLabelOnMobile: true,
      cell: (d) => (
        <div className="gx-row-actions">
          <IconButton label={`Ver ${d.node.name}`} onClick={() => patch({ ver: String(d.id) })}>
            <Eye size={17} aria-hidden="true" />
          </IconButton>
          {permisos.editar && (
            <IconButton label={`Editar ${d.node.name}`} onClick={() => patch({ editar: String(d.id) })}>
              <Pencil size={17} aria-hidden="true" />
            </IconButton>
          )}
          <IconButton label={`Fotografías de ${d.node.name}`} onClick={() => patch({ fotos: String(d.id) })}>
            <Images size={17} aria-hidden="true" />
          </IconButton>
          {permisos.archivar && (
            <IconButton label={`Archivar ${d.node.name}`} tone="danger" onClick={() => archivar(d)}>
              <Archive size={17} aria-hidden="true" />
            </IconButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="gx-section">
      <SectionHead
        description="Perfil turístico de un nodo: una categoría principal, descripción, observaciones y fotografías. El nombre y la ubicación pertenecen al nodo asociado."
        actions={
          permisos.crear && catalogos.data ? (
            <Button variant="primary" icon={<Plus size={17} aria-hidden="true" />} onClick={() => patch({ nuevo: '1' })}>
              Nuevo destino
            </Button>
          ) : undefined
        }
      />
      <Toolbar
        count={list.data ? `${total} ${total === 1 ? 'destino' : 'destinos'}` : 'Cargando…'}
        onClear={filtered ? () => setFilter({ q: null, categoria: null, municipio: null, verificacion: null }) : undefined}
      >
        <SearchBox value={q} onChange={(v) => setFilter({ q: v || null })} placeholder="Buscar por nombre" label="Buscar destinos por nombre" />
        <FilterSelect label="Filtrar por categoría" value={categoryId ? String(categoryId) : ''} onChange={(v) => setFilter({ categoria: v || null })}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filtrar por municipio" value={municipalityId ? String(municipalityId) : ''} onChange={(v) => setFilter({ municipio: v || null })}>
          <option value="">Todos los municipios</option>
          {municipios.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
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
        <EmptyState title="Cargando destinos…" />
      ) : (
        <div aria-busy={list.loading}>
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(d) => String(d.id)}
            caption="Destinos turísticos"
            paginate={false}
            empty={filtered ? <EmptyState title="Ningún destino coincide con los filtros" text="Prueba con otro nombre o limpia los filtros." /> : <EmptyState title="Aún no hay destinos" />}
          />
          {total > 0 && (
            <Pagination
              page={Math.min(page, pages)}
              pages={pages}
              total={total}
              pageSize={size}
              unidad="destinos"
              onPage={(p) => patch({ pagina: p > 1 ? String(p) : null })}
              onPageSize={(n) => patch({ tamano: n === 10 ? null : String(n), pagina: null })}
            />
          )}
        </div>
      )}
      {catalogos.data && (get('nuevo') || editarId) && (
        <FormLoader
          key={editarId ?? 'nuevo'}
          id={editarId}
          categorias={categorias}
          permisos={permisos}
          onClose={() => patch({ nuevo: null, editar: null })}
          onSaved={list.reload}
        />
      )}
      {fotosId && <FotosDestino key={fotosId} id={fotosId} permisos={permisos} onClose={() => patch({ fotos: null })} onChanged={list.reload} />}
      {verId && (
        <DestinoDetalle
          key={verId}
          id={verId}
          permisos={permisos}
          estados={estados}
          onClose={() => patch({ ver: null })}
          onEdit={() => patch({ ver: null, editar: String(verId) })}
          onPhotos={() => patch({ ver: null, fotos: String(verId) })}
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

/** Ventana que carga el destino por id antes de mostrar su contenido. */
function LoadingModal({ title, error, onRetry, onClose }: { title: string; error?: UiError; onRetry: () => void; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} size="md" icon={<Mountain size={20} aria-hidden="true" />} title={title}>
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
          Cargando destino…
        </p>
      )}
    </Modal>
  );
}

function useDestino(id: number) {
  return useApiQuery(`gx-destino-${id}`, (signal) => destinationsService.get(id, signal));
}

function FormLoader({ id, categorias, permisos, onClose, onSaved }: { id?: number; categorias: CatalogItemDto[]; permisos: PermisosDestinos; onClose: () => void; onSaved: () => void }) {
  if (!id) return permisos.crear ? <DestinoForm categorias={categorias} permisos={permisos} onClose={onClose} onSaved={onSaved} /> : null;
  return <EditLoader id={id} categorias={categorias} permisos={permisos} onClose={onClose} onSaved={onSaved} />;
}

function EditLoader({ id, categorias, permisos, onClose, onSaved }: { id: number; categorias: CatalogItemDto[]; permisos: PermisosDestinos; onClose: () => void; onSaved: () => void }) {
  const q = useDestino(id);
  if (!permisos.editar) return null;
  if (!q.data) return <LoadingModal title="Editar destino turístico" error={q.error} onRetry={q.reload} onClose={onClose} />;
  return <DestinoForm destino={q.data} categorias={categorias} permisos={permisos} onClose={onClose} onSaved={onSaved} />;
}

function FotosDestino({ id, permisos, onClose, onChanged }: { id: number; permisos: PermisosDestinos; onClose: () => void; onChanged: () => void }) {
  const q = useDestino(id);
  if (!q.data) return <LoadingModal title="Fotografías" error={q.error} onRetry={q.reload} onClose={onClose} />;
  const nombre = q.data.node.name;
  const puedeEditar = permisos.subirFotos || permisos.editarFotos || permisos.eliminarFotos;
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      icon={<Images size={20} aria-hidden="true" />}
      title={`Fotografías de ${nombre}`}
      description={puedeEditar ? 'Carga imágenes, elige la principal, edita descripciones o elimina fotos. Cada cambio se guarda al momento.' : 'Fotografías registradas del nodo.'}
      footer={
        <Button variant="primary" onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      <NodePhotos nodeId={q.data.node.id} nombre={nombre} permisos={permisos} onChanged={onChanged} />
    </Modal>
  );
}

function DestinoDetalle({ id, permisos, estados, onClose, onEdit, onPhotos, onArchive, onChanged }: {
  id: number;
  permisos: PermisosDestinos;
  estados: CatalogItemDto[];
  onClose: () => void;
  onEdit: () => void;
  onPhotos: () => void;
  onArchive: (d: TouristDestinationDto) => void;
  onChanged: () => void;
}) {
  const q = useDestino(id);
  const historial = useApiQuery(permisos.verificar ? `gx-verif-${id}` : null, (signal) => destinationsService.verifications(id, signal));
  const [view, setView] = useState<number | null>(null);
  const [registrar, setRegistrar] = useState(false);
  const d = q.data;
  if (!d) return <LoadingModal title="Destino" error={q.error} onRetry={q.reload} onClose={onClose} />;
  const n = d.node;
  const fotos = d.photos;
  const principal = primaryPhoto(fotos);
  const nombre = n.name;

  return (
    <Modal
      open
      variant="drawer"
      onClose={onClose}
      icon={<Mountain size={20} aria-hidden="true" />}
      title={nombre}
      description={
        <span className="gx-badges">
          <Badge tone="brand" dot={false}>
            {d.category.name}
          </Badge>
          <EstadoApiBadge status={d.verification_status} />
        </span>
      }
      footer={
        <>
          {permisos.archivar && (
            <Button variant="ghost" onClick={() => onArchive(d)} icon={<Archive size={16} aria-hidden="true" />}>
              Archivar
            </Button>
          )}
          <Button variant="secondary" onClick={onPhotos} icon={<Images size={16} aria-hidden="true" />}>
            Fotos
          </Button>
          {permisos.editar && (
            <Button variant="primary" onClick={onEdit} icon={<Pencil size={16} aria-hidden="true" />}>
              Editar
            </Button>
          )}
        </>
      }
    >
      {principal ? (
        <button type="button" className="gx-cover" onClick={() => setView(fotos.indexOf(principal))} aria-label="Ampliar foto principal">
          <img src={destinationsService.photoUrl(principal)} alt={principal.description ?? `Foto de ${nombre}`} />
          {fotos.length > 1 && <span className="gx-cover__count">{fotos.length} fotos</span>}
        </button>
      ) : (
        <div className="gx-cover gx-cover--empty">
          <Images size={22} aria-hidden="true" />
          <span>Sin fotografías</span>
        </div>
      )}
      {d.description && <p className="gx-lead">{d.description}</p>}
      <NodoResumen node={n} />
      <DetailList
        items={[
          ['Tipo de nodo', n.node_type.name],
          ['Municipio', municipalityName(n) ?? 'Sin municipio registrado'],
          ['Referencia de ubicación', textOrNoData(n.location_reference)],
          ['Coordenadas', n.latitude !== null && n.longitude !== null ? `${coord(n.latitude)}, ${coord(n.longitude)}` : 'Sin coordenadas registradas'],
          ['Observaciones', textOrNoData(d.additional_observations)],
        ]}
      />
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
            <p className="gx-muted">Sin verificaciones registradas. Su estado es el asignado al crearlo.</p>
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
          <Button variant="secondary" size="sm" icon={<ShieldCheck size={15} aria-hidden="true" />} onClick={() => setRegistrar(true)} disabled={estados.length === 0}>
            Registrar verificación
          </Button>
        </>
      )}
      {registrar && (
        <VerificacionDestino
          destino={d}
          estados={estados}
          onClose={() => setRegistrar(false)}
          onDone={() => {
            q.reload();
            historial.reload();
            onChanged();
          }}
        />
      )}
      {view !== null && fotos.length > 0 && (
        <Lightbox
          items={fotos.map((f) => ({ id: String(f.id), src: destinationsService.photoUrl(f), alt: f.description ?? `Foto de ${nombre}`, title: nombre, info: f.description ?? undefined }))}
          start={view}
          onClose={() => setView(null)}
        />
      )}
    </Modal>
  );
}
