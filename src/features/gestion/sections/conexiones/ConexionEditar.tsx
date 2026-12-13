import { useId, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Pencil } from 'lucide-react';
import { connectionsService, findDirection, updateChanges, type ConnectionDetailDto, type Directionality, type EndsDraft } from '../../../connections/api';
import type { NodeDto } from '../../../territorial-map/api/schemas';
import { DIRECCIONALIDAD_LABEL } from '../../data/catalogs';
import { GestionError } from '../../data/store';
import { Combobox } from '../../ui/Combobox';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/controls';
import { useToast } from '../../ui/Toasts';
import { focusFirstInvalid } from '../../ui/useFormState';
import { conErrores } from '../destinos/shared';
import { nodeOptions, useParalelas } from './shared';

/**
 * Edita los nodos y la direccionalidad (PATCH /connections/{id}, permiso connections.update).
 * El backend no modifica los sentidos aquí: se administran desde el detalle. Pasar a dirigida
 * exige eliminar antes el regreso (409).
 */
export function ConexionEditar({ conexion, nodes, onClose, onSaved }: { conexion: ConnectionDetailDto; nodes: readonly NodeDto[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const formId = useId();
  const [draft, setDraft] = useState<EndsDraft>({
    originNodeId: String(conexion.origin_node.id),
    destinationNodeId: String(conexion.destination_node.id),
    directionality: conexion.directionality,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const paralelas = useParalelas(draft.originNodeId, draft.destinationNodeId, conexion.id);
  const tieneRegreso = Boolean(findDirection(conexion, 'REVERSE'));
  const nodosCambiados = draft.originNodeId !== String(conexion.origin_node.id) || draft.destinationNodeId !== String(conexion.destination_node.id);

  const set = (p: Partial<EndsDraft>) => {
    setDraft((d) => ({ ...d, ...p }));
    setErrors({});
    setFormError('');
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { changes, errors: local } = updateChanges(conexion, draft);
    if (Object.keys(local).length) {
      setErrors(local);
      setFormError('Revisa los campos marcados.');
      window.setTimeout(focusFirstInvalid, 0);
      return;
    }
    if (Object.keys(changes).length === 0) {
      setFormError('No hay cambios para guardar.');
      return;
    }
    setBusy(true);
    try {
      await conErrores(() => connectionsService.update(conexion.id, changes), changes.directionality ? 'direccionalidad' : undefined);
      toast('Conexión actualizada.');
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof GestionError) {
        setErrors(err.fieldErrors);
        setFormError(err.message);
        window.setTimeout(focusFirstInvalid, 0);
      } else setFormError('No se pudo guardar la conexión.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      size="lg"
      icon={<Pencil size={20} aria-hidden="true" />}
      title="Editar conexión"
      description="Nodos y direccionalidad. Los sentidos y sus alternativas se administran desde el detalle de la conexión."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={busy}>
            Guardar cambios
          </Button>
        </>
      }
    >
      <form id={formId} className="gx-form" noValidate onSubmit={onSubmit}>
        {formError && (
          <p className="gx-alert gx-alert--error" role="alert">
            {formError}
          </p>
        )}
        <div className="gx-grid gx-grid--2">
          <Combobox label="Nodo de origen" required value={draft.originNodeId} onChange={(v) => set({ originNodeId: v })} options={nodeOptions(nodes)} error={errors.origen} placeholder="Busca por nombre, tipo o municipio…" />
          <Combobox label="Nodo de destino" required value={draft.destinationNodeId} onChange={(v) => set({ destinationNodeId: v })} options={nodeOptions(nodes, draft.originNodeId)} error={errors.destino} placeholder="Busca por nombre, tipo o municipio…" />
        </div>
        {nodosCambiados && (
          <p className="gx-alert gx-alert--info">Al cambiar un nodo, los sentidos y alternativas se conservan tal como están. Revisa después si su distancia, tiempo y costo siguen correspondiendo.</p>
        )}
        {paralelas !== null && paralelas > 0 && (
          <p className="gx-alert gx-alert--info">
            Ya {paralelas === 1 ? 'existe otra conexión' : `existen otras ${paralelas} conexiones`} entre estos nodos. El backend admite conexiones paralelas.
          </p>
        )}
        <fieldset className="gx-choice" aria-invalid={errors.direccionalidad ? true : undefined}>
          <legend className="gx-field__label">
            Direccionalidad <span className="gx-req" aria-hidden="true">*</span>
          </legend>
          <div className="gx-choice__grid gx-choice__grid--2">
            {(['UNDIRECTED', 'DIRECTED'] as Directionality[]).map((d) => (
              <label key={d} className={`gx-choice__opt ${draft.directionality === d ? 'is-on' : ''}`}>
                <input type="radio" name="dir" checked={draft.directionality === d} onChange={() => set({ directionality: d })} className="visually-hidden" />
                {d === 'DIRECTED' ? <ArrowRight size={20} aria-hidden="true" /> : <ArrowLeftRight size={20} aria-hidden="true" />}
                <span className="gx-choice__title">{DIRECCIONALIDAD_LABEL[d]}</span>
                <span className="gx-choice__desc">{d === 'DIRECTED' ? 'Solo sentido de ida.' : 'Admite sentido de ida y de regreso.'}</span>
              </label>
            ))}
          </div>
          {errors.direccionalidad && <p className="gx-field__error">{errors.direccionalidad}</p>}
          {tieneRegreso && !errors.direccionalidad && <p className="gx-field__hint">Tiene sentido de regreso: para pasarla a dirigida, elimínalo primero desde el detalle.</p>}
        </fieldset>
      </form>
    </Modal>
  );
}
