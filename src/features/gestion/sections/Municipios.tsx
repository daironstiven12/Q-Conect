import { useId, useState } from 'react';
import { Building2, Eye, MapPin, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { gestionApi, nodoById, nodosDeMunicipio, conexionesDeNodo, useGestion, type GestionState } from '../data/store';
import type { Municipio } from '../data/types';
import { TIPO_NODO_LABEL } from '../data/catalogs';
import { Modal } from '../ui/Modal';
import { ConfirmDialog, type ConfirmRequest } from '../ui/Confirm';
import { Button, FilterSelect, FormSection, IconButton, NumberField, SearchBox, SelectField, TextAreaField, TextField } from '../ui/controls';
import { DataTable, type Column } from '../ui/DataTable';
import { Badge, RegistroBadge } from '../ui/Badge';
import { DetailList, EmptyState, SectionHead, Toolbar } from '../ui/page';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { useFormState } from '../ui/useFormState';
import { MapPreview } from '../ui/MapPreview';
import { coincide, coord, fecha } from '../ui/format';
import { rutaSeccion } from '../layout/secciones';
import { Link } from 'react-router';

interface Row {
  m: Municipio;
  nombre: string;
  departamento: string;
  activo: boolean;
  nodos: number;
  conCoords: boolean;
}

function filas(s: GestionState): Row[] {
  return s.municipios.map((m) => {
    const n = nodoById(s, m.nodoId);
    return {
      m,
      nombre: n?.nombre ?? '—',
      departamento: s.departamentos.find((d) => d.id === m.departamentoId)?.nombre ?? '—',
      activo: !n?.archivadoEn,
      nodos: nodosDeMunicipio(s, m).length,
      conCoords: n?.latitud !== null && n?.latitud !== undefined,
    };
  });
}

export function MunicipiosSection() {
  const s = useGestion();
  const { get, patch } = useQueryState();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const q = get('q');
  const estado = get('estado');
  const ubic = get('ubicacion');

  const all = filas(s);
  const rows = all.filter(
    (r) => coincide(`${r.nombre} ${r.m.codigoDivipola}`, q) && (!estado || (estado === 'activo') === r.activo) && (!ubic || (ubic === 'con') === r.conCoords),
  );
  const filtered = Boolean(q || estado || ubic);

  const editing = get('editar') ? s.municipios.find((m) => m.id === get('editar')) : undefined;
  const viewing = get('ver') ? s.municipios.find((m) => m.id === get('ver')) : undefined;

  function toggle(r: Row) {
    setConfirm({
      title: r.activo ? `Desactivar «${r.nombre}»` : `Activar «${r.nombre}»`,
      message: r.activo ? 'El municipio quedará inactivo (archivado). Sus nodos y conexiones no se modifican y puedes volver a activarlo.' : 'El municipio volverá a estar activo.',
      confirmLabel: r.activo ? 'Desactivar' : 'Activar',
      action: () => gestionApi.alternarMunicipio(r.m.id),
      onDone: () => toast(r.activo ? 'Municipio desactivado.' : 'Municipio activado.'),
    });
  }
  function remove(r: Row) {
    setConfirm({
      title: `Eliminar «${r.nombre}»`,
      message: (
        <>
          <p>Se eliminará el registro del municipio y su nodo. Esta acción no se puede deshacer.</p>
          <p className="gx-muted">Solo es posible si no tiene nodos, destinos, fotografías ni conexiones relacionados.</p>
        </>
      ),
      confirmLabel: 'Eliminar',
      danger: true,
      action: () => gestionApi.eliminarMunicipio(r.m.id),
      onDone: () => {
        patch({ ver: null });
        toast('Municipio eliminado.');
      },
    });
  }

  const columns: Column<Row>[] = [
    {
      key: 'nombre',
      header: 'Municipio',
      sort: (r) => r.nombre,
      hideLabelOnMobile: true,
      cell: (r) => (
        <div className="gx-cell-main">
          <span className="gx-cell-icon" aria-hidden="true">
            <Building2 size={17} />
          </span>
          <div>
            <button type="button" className="gx-cell-title" onClick={() => patch({ ver: r.m.id })}>
              {r.nombre}
            </button>
            <span className="gx-cell-sub">DIVIPOLA {r.m.codigoDivipola}</span>
          </div>
        </div>
      ),
    },
    { key: 'dep', header: 'Departamento', sort: (r) => r.departamento, cell: (r) => r.departamento },
    { key: 'nodos', header: 'Nodos asociados', sort: (r) => r.nodos, className: 'gx-num', cell: (r) => r.nodos },
    {
      key: 'ubic',
      header: 'Ubicación',
      cell: (r) => (r.conCoords ? <Badge tone="info">Con coordenadas</Badge> : <Badge tone="neutral">Sin coordenadas</Badge>),
    },
    { key: 'estado', header: 'Estado', sort: (r) => (r.activo ? 0 : 1), cell: (r) => <RegistroBadge archivado={!r.activo} inactivo="Inactivo" /> },
    {
      key: 'acc',
      header: '',
      className: 'gx-actions-col',
      hideLabelOnMobile: true,
      cell: (r) => (
        <div className="gx-row-actions">
          <IconButton label={`Ver ${r.nombre}`} onClick={() => patch({ ver: r.m.id })}>
            <Eye size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={`Editar ${r.nombre}`} onClick={() => patch({ editar: r.m.id })}>
            <Pencil size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={r.activo ? `Desactivar ${r.nombre}` : `Activar ${r.nombre}`} onClick={() => toggle(r)}>
            <Power size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={`Eliminar ${r.nombre}`} tone="danger" onClick={() => remove(r)}>
            <Trash2 size={17} aria-hidden="true" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <div className="gx-section">
      <SectionHead
        description="Cada municipio es un registro administrativo (departamento y código DIVIPOLA) representado también por un nodo del grafo de conectividad."
        actions={
          <Button variant="primary" icon={<Plus size={17} aria-hidden="true" />} onClick={() => patch({ nuevo: '1' })}>
            Nuevo municipio
          </Button>
        }
      />
      <Toolbar count={`${rows.length} de ${all.length} municipios`} onClear={filtered ? () => patch({ q: null, estado: null, ubicacion: null }) : undefined}>
        <SearchBox value={q} onChange={(v) => patch({ q: v || null })} placeholder="Buscar por nombre o código DIVIPOLA" label="Buscar municipios" />
        <FilterSelect label="Filtrar por estado" value={estado} onChange={(v) => patch({ estado: v || null })}>
          <option value="">Todos los estados</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </FilterSelect>
        <FilterSelect label="Filtrar por ubicación" value={ubic} onChange={(v) => patch({ ubicacion: v || null })}>
          <option value="">Toda ubicación</option>
          <option value="con">Con coordenadas</option>
          <option value="sin">Sin coordenadas</option>
        </FilterSelect>
      </Toolbar>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(r) => r.m.id}
        caption="Municipios"
        resetKey={`${q}|${estado}|${ubic}`}
        initialSort={{ key: 'nombre', dir: 'asc' }}
        rowClassName={(r) => (r.activo ? '' : 'is-archived')}
        empty={
          filtered ? (
            <EmptyState title="Ningún municipio coincide con los filtros" text="Prueba con otro término o limpia los filtros." />
          ) : (
            <EmptyState title="Aún no hay municipios" action={<Button variant="primary" onClick={() => patch({ nuevo: '1' })}>Registrar municipio</Button>} />
          )
        }
      />

      {(get('nuevo') || editing) && <MunicipioForm key={editing?.id ?? 'nuevo'} municipio={editing} onClose={() => patch({ nuevo: null, editar: null })} />}
      {viewing && (
        <MunicipioDetalle
          municipio={viewing}
          onClose={() => patch({ ver: null })}
          onEdit={() => patch({ ver: null, editar: viewing.id })}
          onDelete={() => {
            const r = all.find((x) => x.m.id === viewing.id);
            if (r) remove(r);
          }}
        />
      )}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function MunicipioForm({ municipio, onClose }: { municipio?: Municipio; onClose: () => void }) {
  const s = useGestion();
  const toast = useToast();
  const formId = useId();
  const nodo = municipio ? nodoById(s, municipio.nodoId) : undefined;
  const f = useFormState({
    nombre: nodo?.nombre ?? '',
    departamentoId: municipio?.departamentoId ?? s.departamentos[0]?.id ?? '',
    codigoDivipola: municipio?.codigoDivipola ?? '',
    referenciaUbicacion: nodo?.referenciaUbicacion ?? '',
    latitud: nodo?.latitud ?? null,
    longitud: nodo?.longitud ?? null,
  });
  const v = f.values;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await f.submit((d) => gestionApi.guardarMunicipio(d, municipio?.id).then(() => undefined));
    if (ok) {
      toast(municipio ? 'Cambios guardados.' : 'Municipio registrado.');
      onClose();
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={f.busy}
      size="lg"
      icon={<Building2 size={20} aria-hidden="true" />}
      title={municipio ? `Editar municipio` : 'Nuevo municipio'}
      description={municipio ? nodo?.nombre : 'Registra el municipio y su nodo en el grafo. Los campos con * son obligatorios.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={f.busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={f.busy}>
            {municipio ? 'Guardar cambios' : 'Registrar municipio'}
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
        <FormSection title="Información administrativa">
          <div className="gx-grid gx-grid--2">
            <TextField label="Nombre del municipio" required maxLength={150} value={v.nombre} onChange={(e) => f.set('nombre', e.target.value)} error={f.errors.nombre} autoComplete="off" />
            <SelectField label="Departamento" required value={v.departamentoId} onChange={(e) => f.set('departamentoId', e.target.value)} error={f.errors.departamentoId}>
              <option value="">Selecciona…</option>
              {s.departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Código DIVIPOLA"
              required
              inputMode="numeric"
              maxLength={5}
              value={v.codigoDivipola}
              onChange={(e) => f.set('codigoDivipola', e.target.value.replace(/\D/g, ''))}
              error={f.errors.codigoDivipola}
              hint="Código municipal del DANE (5 dígitos)."
            />
          </div>
        </FormSection>
        <FormSection title="Ubicación del nodo municipal" description="Opcional. Latitud y longitud se registran juntas.">
          <TextAreaField label="Referencia de ubicación" maxLength={500} rows={2} value={v.referenciaUbicacion} onChange={(e) => f.set('referenciaUbicacion', e.target.value)} error={f.errors.referenciaUbicacion} />
          <div className="gx-grid gx-grid--2">
            <NumberField label="Latitud" step="any" value={v.latitud} onValue={(x) => f.set('latitud', x)} error={f.errors.latitud} hint="Entre -90 y 90" />
            <NumberField label="Longitud" step="any" value={v.longitud} onValue={(x) => f.set('longitud', x)} error={f.errors.longitud} hint="Entre -180 y 180" />
          </div>
          <MapPreview
            lat={v.latitud}
            lng={v.longitud}
            label="Vista previa de la ubicación del municipio"
            onPick={(lat, lng) => f.setValues((x) => ({ ...x, latitud: lat, longitud: lng }))}
          />
        </FormSection>
      </form>
    </Modal>
  );
}

function MunicipioDetalle({ municipio, onClose, onEdit, onDelete }: { municipio: Municipio; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  const s = useGestion();
  const n = nodoById(s, municipio.nodoId);
  const miembros = nodosDeMunicipio(s, municipio);
  const con = conexionesDeNodo(s, municipio.nodoId).length;
  return (
    <Modal
      open
      variant="drawer"
      onClose={onClose}
      icon={<Building2 size={20} aria-hidden="true" />}
      title={n?.nombre ?? 'Municipio'}
      description={<RegistroBadge archivado={Boolean(n?.archivadoEn)} inactivo="Inactivo" />}
      footer={
        <>
          <Button variant="ghost" onClick={onDelete} icon={<Trash2 size={16} aria-hidden="true" />}>
            Eliminar
          </Button>
          <Button variant="primary" onClick={onEdit} icon={<Pencil size={16} aria-hidden="true" />}>
            Editar
          </Button>
        </>
      }
    >
      <DetailList
        items={[
          ['Departamento', s.departamentos.find((d) => d.id === municipio.departamentoId)?.nombre],
          ['Código DIVIPOLA', municipio.codigoDivipola],
          ['Referencia de ubicación', n?.referenciaUbicacion],
          ['Coordenadas', n?.latitud !== null && n ? `${coord(n.latitud)}, ${coord(n.longitud)}` : null],
          ['Conexiones del nodo municipal', con],
          ['Actualizado', fecha(municipio.actualizadoEn)],
        ]}
      />
      {n && n.latitud !== null && <MapPreview lat={n.latitud} lng={n.longitud} label={`Ubicación de ${n.nombre}`} />}
      <h3 className="gx-subtitle">Nodos asociados ({miembros.length})</h3>
      {miembros.length === 0 ? (
        <p className="gx-muted">Este municipio aún no tiene nodos asociados.</p>
      ) : (
        <ul className="gx-mini-list">
          {miembros.map((x) => (
            <li key={x.id}>
              <MapPin size={15} aria-hidden="true" />
              <Link to={`${rutaSeccion('nodos')}?ver=${x.id}`}>{x.nombre}</Link>
              <span className="gx-muted">{TIPO_NODO_LABEL[x.tipo]}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
