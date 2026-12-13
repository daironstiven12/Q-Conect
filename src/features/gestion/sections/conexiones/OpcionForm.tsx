import { useId, useState } from 'react';
import { Route } from 'lucide-react';
import {
  connectionsService,
  directionEnds,
  draftFromOption,
  emptyOptionDraft,
  findDirection,
  optionInput,
  validateOption,
  type ConnectionDetailDto,
  type Direction,
  type OptionDraft,
  type TransportModeDto,
  type TransportOptionDto,
} from '../../../connections/api';
import { GestionError } from '../../data/store';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/controls';
import { useToast } from '../../ui/Toasts';
import { focusFirstInvalid } from '../../ui/useFormState';
import { conErrores } from '../destinos/shared';
import { OpcionCampos } from './OpcionCampos';
import { SENTIDO_CORTO } from './shared';

/**
 * Agrega (POST) o actualiza (PATCH) una alternativa de un sentido; permiso connections.update.
 * Un medio repetido en el sentido responde 409 y el mensaje queda junto al campo.
 */
export function OpcionForm({ conexion, sentido, opcion, modes, onClose, onSaved }: {
  conexion: ConnectionDetailDto;
  sentido: Direction;
  opcion?: TransportOptionDto;
  modes: readonly TransportModeDto[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const formId = useId();
  const [draft, setDraft] = useState<OptionDraft>(() => (opcion ? draftFromOption(opcion) : emptyOptionDraft()));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const { from, to } = directionEnds(conexion, sentido);
  const taken = (findDirection(conexion, sentido)?.transport_options ?? []).filter((o) => o.id !== opcion?.id).map((o) => String(o.transport_mode.id));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const local = validateOption(draft);
    if (Object.keys(local).length) {
      setErrors(local);
      setFormError('Revisa los campos marcados.');
      window.setTimeout(focusFirstInvalid, 0);
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      const data = optionInput(draft);
      await conErrores(() => (opcion ? connectionsService.updateOption(conexion.id, sentido, opcion.id, data) : connectionsService.addOption(conexion.id, sentido, data)), 'modo');
      toast(opcion ? 'Alternativa actualizada.' : 'Alternativa agregada.');
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof GestionError) {
        setErrors(err.fieldErrors);
        setFormError(err.message);
        window.setTimeout(focusFirstInvalid, 0);
      } else setFormError('No se pudo guardar la alternativa.');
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
      icon={<Route size={20} aria-hidden="true" />}
      title={opcion ? 'Editar alternativa de transporte' : 'Nueva alternativa de transporte'}
      description={`Sentido ${SENTIDO_CORTO[sentido].toLowerCase()}: ${from.name} → ${to.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={busy}>
            {opcion ? 'Guardar cambios' : 'Agregar alternativa'}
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
        <p className="gx-field__hint">Distancia, tiempo y costo pertenecen solo a este sentido. Deja en blanco lo que no se conozca: se guardará como «sin dato».</p>
        <OpcionCampos
          draft={draft}
          onChange={(p) => {
            setDraft((d) => ({ ...d, ...p }));
            setErrors({});
          }}
          errors={errors}
          modes={modes}
          takenModeIds={taken}
        />
      </form>
    </Modal>
  );
}
