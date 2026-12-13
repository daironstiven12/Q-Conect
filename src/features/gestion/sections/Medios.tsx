import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Eye, Pencil, Plus, Power, Sailboat, Trash2, Waypoints } from 'lucide-react';
import { etiquetaConexion, gestionApi, useGestion, usoDeMedio } from '../data/store';
import type { MedioTransporte } from '../data/types';
import { Modal } from '../ui/Modal';
import { ConfirmDialog, type ConfirmRequest } from '../ui/Confirm';
import { Button, FilterSelect, IconButton, SearchBox, Switch, TextAreaField, TextField } from '../ui/controls';
import { DataTable, type Column } from '../ui/DataTable';
import { RegistroBadge } from '../ui/Badge';
import { DetailList, EmptyState, SectionHead, Toolbar } from '../ui/page';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { useFormState } from '../ui/useFormState';
import { coincide } from '../ui/format';
import { rutaSeccion } from '../layout/secciones';

export function MediosSection() {
  const s = useGestion();
  const { get, patch } = useQueryState();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const q = get('q');
  const estado = get('estado');
  const rows = s.medios.filter((m) => coincide(`${m.nombre} ${m.codigo} ${m.descripcion ?? ''}`, q) && (!estado || (estado === 'activo') === m.activo));
  const filtered = Boolean(q || estado);
  const editing = get('editar') ? s.medios.find((m) => m.id === get('editar')) : undefined;
  const viewing = get('ver') ? s.medios.find((m) => m.id === get('ver')) : undefined;

  function toggle(m: MedioTransporte) {
    setConfirm({
      title: m.activo ? `Desactivar «${m.nombre}»` : `Activar «${m.nombre}»`,
      message: m.activo ? 'No podrá elegirse en nuevas opciones de transporte. Las conexiones que ya lo usan no cambian.' : 'Volverá a estar disponible para las opciones de transporte.',
      confirmLabel: m.activo ? 'Desactivar' : 'Activar',
      action: () => gestionApi.guardarMedio({ ...m, activo: !m.activo }, m.id).then(() => undefined),
      onDone: () => toast(m.activo ? 'Medio desactivado.' : 'Medio activado.'),
    });
  }
  function remove(m: MedioTransporte) {
    setConfirm({
      title: `Eliminar «${m.nombre}»`,
      message: <p>Se eliminará el medio del catálogo. Solo es posible si ninguna conexión lo usa.</p>,
      confirmLabel: 'Eliminar',
      danger: true,
      action: () => gestionApi.eliminarMedio(m.id),
      onDone: () => {
        patch({ ver: null });
        toast('Medio eliminado.');
      },
    });
  }

  const columns: Column<MedioTransporte>[] = [
    {
      key: 'nombre',
      header: 'Medio',
      sort: (m) => m.nombre,
      hideLabelOnMobile: true,
      cell: (m) => (
        <div className="gx-cell-main">
          <span className="gx-cell-icon" aria-hidden="true">
            <Sailboat size={17} />
          </span>
          <div>
            <button type="button" className="gx-cell-title" onClick={() => patch({ ver: m.id })}>
              {m.nombre}
            </button>
            <span className="gx-cell-sub gx-mono">{m.codigo}</span>
          </div>
        </div>
      ),
    },
    { key: 'desc', header: 'Descripción', className: 'gx-col-desc', cell: (m) => m.descripcion ?? <span className="gx-muted">Sin descripción</span> },
    { key: 'uso', header: 'Conexiones relacionadas', className: 'gx-num', sort: (m) => usoDeMedio(s, m.id), cell: (m) => usoDeMedio(s, m.id) },
    { key: 'estado', header: 'Estado', sort: (m) => (m.activo ? 0 : 1), cell: (m) => <RegistroBadge archivado={!m.activo} inactivo="Inactivo" /> },
    {
      key: 'acc',
      header: '',
      className: 'gx-actions-col',
      hideLabelOnMobile: true,
      cell: (m) => (
        <div className="gx-row-actions">
          <IconButton label={`Ver ${m.nombre}`} onClick={() => patch({ ver: m.id })}>
            <Eye size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={`Editar ${m.nombre}`} onClick={() => patch({ editar: m.id })}>
            <Pencil size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={m.activo ? `Desactivar ${m.nombre}` : `Activar ${m.nombre}`} onClick={() => toggle(m)}>
            <Power size={17} aria-hidden="true" />
          </IconButton>
          <IconButton label={`Eliminar ${m.nombre}`} tone="danger" onClick={() => remove(m)}>
            <Trash2 size={17} aria-hidden="true" />
          </IconButton>
        </div>
      ),
    },
  ];

  const usan = viewing ? s.conexiones.filter((c) => c.sentidos.some((x) => x.opciones.some((o) => o.medioId === viewing.id))) : [];

  return (
    <div className="gx-section">
      <SectionHead
        description="Catálogo de medios de transporte. Las opciones de transporte de cada conexión reutilizan estos medios."
        actions={
          <Button variant="primary" icon={<Plus size={17} aria-hidden="true" />} onClick={() => patch({ nuevo: '1' })}>
            Nuevo medio
          </Button>
        }
      />
      <Toolbar count={`${rows.length} de ${s.medios.length} medios`} onClear={filtered ? () => patch({ q: null, estado: null }) : undefined}>
        <SearchBox value={q} onChange={(v) => patch({ q: v || null })} placeholder="Buscar por nombre o código" label="Buscar medios de transporte" />
        <FilterSelect label="Filtrar por estado" value={estado} onChange={(v) => patch({ estado: v || null })}>
          <option value="">Todos los estados</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </FilterSelect>
      </Toolbar>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(m) => m.id}
        caption="Medios de transporte"
        resetKey={`${q}|${estado}`}
        rowClassName={(m) => (m.activo ? '' : 'is-archived')}
        empty={filtered ? <EmptyState title="Ningún medio coincide" /> : <EmptyState title="Aún no hay medios de transporte" />}
      />
      {(get('nuevo') || editing) && <MedioForm key={editing?.id ?? 'nuevo'} medio={editing} onClose={() => patch({ nuevo: null, editar: null })} />}
      {viewing && (
        <Modal
          open
          variant="drawer"
          onClose={() => patch({ ver: null })}
          icon={<Sailboat size={20} aria-hidden="true" />}
          title={viewing.nombre}
          description={<RegistroBadge archivado={!viewing.activo} inactivo="Inactivo" />}
          footer={
            <>
              <Button variant="ghost" onClick={() => remove(viewing)} icon={<Trash2 size={16} aria-hidden="true" />}>
                Eliminar
              </Button>
              <Button variant="primary" onClick={() => patch({ ver: null, editar: viewing.id })} icon={<Pencil size={16} aria-hidden="true" />}>
                Editar
              </Button>
            </>
          }
        >
          <DetailList items={[['Código', <span className="gx-mono">{viewing.codigo}</span>], ['Descripción', viewing.descripcion], ['Conexiones relacionadas', usan.length]]} />
          <h3 className="gx-subtitle">Conexiones que lo usan</h3>
          {usan.length === 0 ? (
            <p className="gx-muted">Ninguna conexión usa este medio.</p>
          ) : (
            <ul className="gx-mini-list">
              {usan.map((c) => (
                <li key={c.id}>
                  <Waypoints size={15} aria-hidden="true" />
                  <Link to={`${rutaSeccion('conexiones')}?ver=${c.id}`}>{etiquetaConexion(s, c)}</Link>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function MedioForm({ medio, onClose }: { medio?: MedioTransporte; onClose: () => void }) {
  const toast = useToast();
  const formId = useId();
  const f = useFormState({ nombre: medio?.nombre ?? '', codigo: medio?.codigo ?? '', descripcion: medio?.descripcion ?? '', activo: medio?.activo ?? true });
  const v = f.values;
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await f.submit((d) => gestionApi.guardarMedio(d, medio?.id).then(() => undefined));
    if (ok) {
      toast(medio ? 'Cambios guardados.' : 'Medio registrado.');
      onClose();
    }
  }
  return (
    <Modal
      open
      onClose={onClose}
      busy={f.busy}
      size="md"
      icon={<Sailboat size={20} aria-hidden="true" />}
      title={medio ? 'Editar medio de transporte' : 'Nuevo medio de transporte'}
      description="Los campos con * son obligatorios."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={f.busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={f.busy}>
            {medio ? 'Guardar cambios' : 'Registrar medio'}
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
        <div className="gx-grid gx-grid--2">
          <TextField label="Nombre" required maxLength={80} value={v.nombre} onChange={(e) => f.set('nombre', e.target.value)} error={f.errors.nombre} autoComplete="off" />
          <TextField
            label="Código"
            required
            maxLength={50}
            value={v.codigo}
            onChange={(e) => f.set('codigo', e.target.value.toLowerCase().replace(/\s+/g, '_'))}
            error={f.errors.codigo}
            hint="Identificador estable: minúsculas, números y guion bajo."
            className="gx-mono-field"
          />
        </div>
        <TextAreaField label="Descripción" rows={3} maxLength={255} value={v.descripcion} onChange={(e) => f.set('descripcion', e.target.value)} error={f.errors.descripcion} />
        <Switch label="Medio activo" checked={v.activo} onChange={(x) => f.set('activo', x)} hint="Solo los medios activos se ofrecen al registrar opciones de transporte." />
      </form>
    </Modal>
  );
}
