import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Crosshair, Eye, Info, MapPin, Pencil, Plus, Power, Tag, Trash2, Waypoints } from 'lucide-react';
import {
  conexionesDeNodo,
  estadoUbicacion,
  etiquetaConexion,
  fotosDeNodo,
  gestionApi,
  municipioNombreDeNodo,
  nombreMunicipio,
  useGestion,
  type EstadoUbicacion,
} from '../data/store';
import type { Nodo, TipoNodo } from '../data/types';
import { CATEGORIA_LABEL, TIPO_NODO_LABEL, TIPOS_NODO } from '../data/catalogs';
import { Modal } from '../ui/Modal';
import { ConfirmDialog, type ConfirmRequest } from '../ui/Confirm';
import { Button, FilterSelect, FormSection, IconButton, NumberField, SearchBox, SelectField, TextAreaField, TextField } from '../ui/controls';
import { Combobox } from '../ui/Combobox';
import { DataTable, type Column } from '../ui/DataTable';
import { Badge, RegistroBadge, type Tone } from '../ui/Badge';
import { DetailList, EmptyState, SectionHead, Toolbar } from '../ui/page';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { useFormState } from '../ui/useFormState';
import { MapPreview } from '../ui/MapPreview';
import { coincide, coord, fecha } from '../ui/format';
import { rutaSeccion } from '../layout/secciones';

const UBIC: Record<EstadoUbicacion, { label: string; tone: Tone; help: string }> = {
  gps: { label: 'Con precisión GPS', tone: 'success', help: 'Coordenadas con precisión GPS registrada.' },
  aproximada: { label: 'Aproximada', tone: 'warning', help: 'Coordenadas sin precisión GPS registrada (referenciales).' },
  sin: { label: 'Sin ubicación', tone: 'neutral', help: 'El nodo no tiene coordenadas.' },
};

export function UbicacionBadge({ n }: { n: Nodo }) {
  const u = UBIC[estadoUbicacion(n)];
  return (
    <span title={u.help}>
      <Badge tone={u.tone}>{u.label}</Badge>
    </span>
  );
}

export function NodosSection() {
  const s = useGestion();
  const { get, patch } = useQueryState();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const q = get('q');
  const mun = get('municipio');
  const tipo = get('tipo');
  const ubic = get('ubicacion');

  const rows = s.nodos.filter(
    (n) =>
      coincide(n.nombre, q) &&
      (!mun || n.municipioId === mun || (n.tipo === 'municipality' && s.municipios.find((m) => m.id === mun)?.nodoId === n.id)) &&
      (!tipo || n.tipo === tipo) &&
      (!ubic || estadoUbicacion(n) === ubic),
  );
  const filtered = Boolean(q || mun || tipo || ubic);
  const editing = get('editar') ? s.nodos.find((n) => n.id === get('editar')) : undefined;
  const viewing = get('ver') ? s.nodos.find((n) => n.id === get('ver')) : undefined;

  function toggle(n: Nodo) {
    setConfirm({
      title: n.archivadoEn ? `Activar «${n.nombre}»` : `Archivar «${n.nombre}»`,
      message: n.archivadoEn ? 'El nodo volverá a estar activo.' : 'El nodo quedará archivado: se conserva su historial y puedes reactivarlo.',
      confirmLabel: n.archivadoEn ? 'Activar' : 'Archivar',
      action: () => gestionApi.alternarNodo(n.id),
      onDone: () => toast(n.archivadoEn ? 'Nodo activado.' : 'Nodo archivado.'),
    });
  }
  function remove(n: Nodo) {
    setConfirm({
      title: `Eliminar «${n.nombre}»`,
      message: (
        <>
          <p>Se eliminará el nodo de forma permanente.</p>
          <p className="gx-muted">Solo es posible si no tiene conexiones, destino turístico ni fotografías relacionadas. Si los tiene, archívalo.</p>
        </>
      ),
      confirmLabel: 'Eliminar',
      danger: true,
      action: () => gestionApi.eliminarNodo(n.id),
      onDone: () => {
        patch({ ver: null });
        toast('Nodo eliminado.');
      },
    });
  }

  const columns: Column<Nodo>[] = [
    {
      key: 'nombre',
      header: 'Nombre',
      sort: (n) => n.nombre,
      hideLabelOnMobile: true,
      cell: (n) => (
        <div className="gx-cell-main">
          <span className="gx-cell-icon" aria-hidden="true">
            <MapPin size={17} />
          </span>
          <div>
            <button type="button" className="gx-cell-title" onClick={() => patch({ ver: n.id })}>
              {n.nombre}
            </button>
            <span className="gx-cell-sub">{TIPO_NODO_LABEL[n.tipo]}</span>
          </div>
        </div>
      ),
    },
    { key: 'mun', header: 'Municipio', sort: (n) => municipioNombreDeNodo(s, n), cell: (n) => municipioNombreDeNodo(s, n) },
    {
      key: 'coord',
      header: 'Coordenadas',
      cell: (n) => (n.latitud === null ? <span className="gx-muted">—</span> : <span className="gx-mono">{coord(n.latitud)}, {coord(n.longitud)}</span>),
    },
    { key: 'ubic', header: 'Ubicación', sort: (n) => estadoUbicacion(n), cell: (n) => <UbicacionBadge n={n} /> },
    { key: 'estado', header: 'Estado', sort: (n) => (n.archivadoEn ? 1 : 0), cell: (n) => <RegistroBadge archivado={Boolean(n.archivadoEn)} /> },
    {
      key: 'acc',
      header: '',
      className: 'gx-actions-col',
      hideLabelOnMobile: true,
      cell: (n) => (
        <div className="gx-row-actions">
          <IconButton label={`Ver ${n.nombre}`} onClick={() => patch({ ver: n.id })}>
            <Eye size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={`Editar ${n.nombre}`} onClick={() => patch({ editar: n.id })}>
            <Pencil size={17} aria-hidden="true" />
          </IconButton>
          {n.tipo !== 'municipality' && (
            <>
              <IconButton label={n.archivadoEn ? `Activar ${n.nombre}` : `Archivar ${n.nombre}`} onClick={() => toggle(n)}>
                <Power size={17} aria-hidden="true" />
              </IconButton>
              <IconButton label={`Eliminar ${n.nombre}`} tone="danger" onClick={() => remove(n)}>
                <Trash2 size={17} aria-hidden="true" />
              </IconButton>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="gx-section">
      <SectionHead
        description="Lugares del grafo de conectividad. Los nodos municipales se administran desde Municipios; aquí puedes registrar atractivos, comunidades y puntos de referencia."
        actions={
          <Button variant="primary" icon={<Plus size={17} aria-hidden="true" />} onClick={() => patch({ nuevo: '1' })}>
            Nuevo nodo
          </Button>
        }
      />
      <Toolbar count={`${rows.length} de ${s.nodos.length} nodos`} onClear={filtered ? () => patch({ q: null, municipio: null, tipo: null, ubicacion: null }) : undefined}>
        <SearchBox value={q} onChange={(v) => patch({ q: v || null })} placeholder="Buscar por nombre" label="Buscar nodos" />
        <FilterSelect label="Filtrar por municipio" value={mun} onChange={(v) => patch({ municipio: v || null })}>
          <option value="">Todos los municipios</option>
          {s.municipios.map((m) => (
            <option key={m.id} value={m.id}>
              {nombreMunicipio(s, m)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filtrar por tipo de nodo" value={tipo} onChange={(v) => patch({ tipo: v || null })}>
          <option value="">Todos los tipos</option>
          {TIPOS_NODO.map((t) => (
            <option key={t} value={t}>
              {TIPO_NODO_LABEL[t]}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filtrar por ubicación" value={ubic} onChange={(v) => patch({ ubicacion: v || null })}>
          <option value="">Toda ubicación</option>
          <option value="gps">Con precisión GPS</option>
          <option value="aproximada">Aproximada</option>
          <option value="sin">Sin ubicación</option>
        </FilterSelect>
      </Toolbar>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(n) => n.id}
        caption="Nodos y lugares"
        resetKey={`${q}|${mun}|${tipo}|${ubic}`}
        initialSort={{ key: 'nombre', dir: 'asc' }}
        rowClassName={(n) => (n.archivadoEn ? 'is-archived' : '')}
        empty={filtered ? <EmptyState title="Ningún nodo coincide con los filtros" text="Prueba con otro término o limpia los filtros." /> : <EmptyState title="Aún no hay nodos" />}
      />
      {(get('nuevo') || editing) && <NodoForm key={editing?.id ?? 'nuevo'} nodo={editing} onClose={() => patch({ nuevo: null, editar: null })} />}
      {viewing && <NodoDetalle nodo={viewing} onClose={() => patch({ ver: null })} onEdit={() => patch({ ver: null, editar: viewing.id })} onDelete={viewing.tipo === 'municipality' ? undefined : () => remove(viewing)} />}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function NodoForm({ nodo, onClose }: { nodo?: Nodo; onClose: () => void }) {
  const s = useGestion();
  const toast = useToast();
  const formId = useId();
  const esMunicipal = nodo?.tipo === 'municipality';
  const f = useFormState({
    nombre: nodo?.nombre ?? '',
    tipo: (nodo?.tipo ?? '') as TipoNodo,
    municipioId: nodo?.municipioId ?? null,
    referenciaUbicacion: nodo?.referenciaUbicacion ?? '',
    latitud: nodo?.latitud ?? null,
    longitud: nodo?.longitud ?? null,
    altitud: nodo?.altitud ?? null,
    precisionGps: nodo?.precisionGps ?? null,
  });
  const v = f.values;
  const municipios = s.municipios.map((m) => ({ value: m.id, label: nombreMunicipio(s, m), hint: `DIVIPOLA ${m.codigoDivipola}` }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await f.submit((d) => gestionApi.guardarNodo({ ...d, municipioId: d.tipo === 'municipality' ? null : d.municipioId }, nodo?.id).then(() => undefined));
    if (ok) {
      toast(nodo ? 'Cambios guardados.' : 'Nodo registrado.');
      onClose();
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={f.busy}
      size="xl"
      icon={<MapPin size={20} aria-hidden="true" />}
      title={nodo ? 'Editar nodo' : 'Nuevo nodo'}
      description={nodo ? nodo.nombre : 'Registra un lugar del grafo. Los campos con * son obligatorios.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={f.busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={f.busy}>
            {nodo ? 'Guardar cambios' : 'Registrar nodo'}
          </Button>
        </>
      }
    >
      <form id={formId} className="gx-form gx-form--split" noValidate onSubmit={onSubmit}>
        <div className="gx-form__col">
          {f.formError && (
            <p className="gx-alert gx-alert--error" role="alert">
              {f.formError}
            </p>
          )}
          <FormSection title="Información general" icon={<Info size={17} aria-hidden="true" />}>
            <TextField label="Nombre del nodo" required maxLength={150} value={v.nombre} onChange={(e) => f.set('nombre', e.target.value)} error={f.errors.nombre} autoComplete="off" />
          </FormSection>
          <FormSection title="Clasificación" icon={<Tag size={17} aria-hidden="true" />}>
            <SelectField
              label="Tipo de nodo"
              required
              value={v.tipo}
              disabled={esMunicipal}
              onChange={(e) => f.set('tipo', e.target.value as TipoNodo)}
              error={f.errors.tipo}
              hint={esMunicipal ? 'Este nodo representa un municipio; su tipo no se cambia.' : 'Los municipios se registran en la sección Municipios.'}
            >
              <option value="">Selecciona…</option>
              {TIPOS_NODO.filter((t) => esMunicipal || t !== 'municipality').map((t) => (
                <option key={t} value={t}>
                  {TIPO_NODO_LABEL[t]}
                </option>
              ))}
            </SelectField>
          </FormSection>
          {!esMunicipal && (
            <FormSection title="Municipio" description="Pertenencia administrativa del nodo (no es una conexión del grafo).">
              <Combobox label="Municipio" required value={v.municipioId ?? ''} onChange={(x) => f.set('municipioId', x || null)} options={municipios} error={f.errors.municipioId} placeholder="Busca un municipio…" />
            </FormSection>
          )}
          <FormSection title="Ubicación">
            <TextAreaField label="Referencia de ubicación" rows={2} maxLength={500} value={v.referenciaUbicacion} onChange={(e) => f.set('referenciaUbicacion', e.target.value)} error={f.errors.referenciaUbicacion} hint="Ej.: dirección, barrio o indicaciones para llegar." />
          </FormSection>
          <FormSection title="Información complementaria">
            <div className="gx-grid gx-grid--2">
              <NumberField label="Altitud (m s. n. m.)" step="any" value={v.altitud} onValue={(x) => f.set('altitud', x)} error={f.errors.altitud} />
              <NumberField label="Precisión GPS (m)" min={0} step="any" value={v.precisionGps} onValue={(x) => f.set('precisionGps', x)} error={f.errors.precisionGps} hint="Si se registra, la ubicación se considera tomada con GPS." />
            </div>
          </FormSection>
        </div>
        <div className="gx-form__col">
          <FormSection title="Coordenadas" icon={<Crosshair size={17} aria-hidden="true" />} description="Opcionales; latitud y longitud se registran juntas.">
            <div className="gx-grid gx-grid--2">
              <NumberField label="Latitud" step="any" value={v.latitud} onValue={(x) => f.set('latitud', x)} error={f.errors.latitud} hint="Entre -90 y 90" />
              <NumberField label="Longitud" step="any" value={v.longitud} onValue={(x) => f.set('longitud', x)} error={f.errors.longitud} hint="Entre -180 y 180" />
            </div>
            <MapPreview lat={v.latitud} lng={v.longitud} label="Vista previa de la ubicación del nodo" onPick={(lat, lng) => f.setValues((x) => ({ ...x, latitud: lat, longitud: lng }))} />
            {v.latitud !== null && (
              <button type="button" className="gx-link-btn" onClick={() => f.setValues((x) => ({ ...x, latitud: null, longitud: null }))}>
                Quitar coordenadas
              </button>
            )}
          </FormSection>
        </div>
      </form>
    </Modal>
  );
}

function NodoDetalle({ nodo, onClose, onEdit, onDelete }: { nodo: Nodo; onClose: () => void; onEdit: () => void; onDelete?: () => void }) {
  const s = useGestion();
  const destino = s.destinos.find((d) => d.nodoId === nodo.id);
  const conexiones = conexionesDeNodo(s, nodo.id);
  const fotos = fotosDeNodo(s, nodo.id);
  return (
    <Modal
      open
      variant="drawer"
      onClose={onClose}
      icon={<MapPin size={20} aria-hidden="true" />}
      title={nodo.nombre}
      description={
        <span className="gx-badges">
          <Badge tone="brand" dot={false}>
            {TIPO_NODO_LABEL[nodo.tipo]}
          </Badge>
          <UbicacionBadge n={nodo} />
          <RegistroBadge archivado={Boolean(nodo.archivadoEn)} />
        </span>
      }
      footer={
        <>
          {onDelete && (
            <Button variant="ghost" onClick={onDelete} icon={<Trash2 size={16} aria-hidden="true" />}>
              Eliminar
            </Button>
          )}
          <Button variant="primary" onClick={onEdit} icon={<Pencil size={16} aria-hidden="true" />}>
            Editar
          </Button>
        </>
      }
    >
      <DetailList
        items={[
          ['Municipio', municipioNombreDeNodo(s, nodo)],
          ['Referencia de ubicación', nodo.referenciaUbicacion],
          ['Coordenadas', nodo.latitud !== null ? `${coord(nodo.latitud)}, ${coord(nodo.longitud)}` : null],
          ['Altitud', nodo.altitud !== null ? `${nodo.altitud} m s. n. m.` : null],
          ['Precisión GPS', nodo.precisionGps !== null ? `${nodo.precisionGps} m` : null],
          [
            'Destino turístico',
            destino ? (
              <Link to={`${rutaSeccion('destinos')}?ver=${destino.id}`}>Sí · {CATEGORIA_LABEL[destino.categoria]}</Link>
            ) : (
              'No tiene perfil turístico'
            ),
          ],
          ['Fotografías', fotos.length ? <Link to={`${rutaSeccion('galeria')}?nodo=${nodo.id}`}>{fotos.length} foto(s)</Link> : 0],
          ['Actualizado', fecha(nodo.actualizadoEn)],
        ]}
      />
      {nodo.latitud !== null && <MapPreview lat={nodo.latitud} lng={nodo.longitud} label={`Ubicación de ${nodo.nombre}`} />}
      <h3 className="gx-subtitle">Conexiones ({conexiones.length})</h3>
      {conexiones.length === 0 ? (
        <p className="gx-muted">Este nodo aún no participa en conexiones.</p>
      ) : (
        <ul className="gx-mini-list">
          {conexiones.map((c) => (
            <li key={c.id}>
              <Waypoints size={15} aria-hidden="true" />
              <Link to={`${rutaSeccion('conexiones')}?ver=${c.id}`}>{etiquetaConexion(s, c)}</Link>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
