import { useId } from 'react';
import { ShieldCheck } from 'lucide-react';
import { connectionLabel, connectionsService, type ConnectionDetailDto } from '../../../connections/api';
import { optionalText } from '../../../destinations/api';
import type { CatalogItemDto } from '../../../territorial-map/api/schemas';
import { GestionError } from '../../data/store';
import { Modal } from '../../ui/Modal';
import { Button, TextAreaField } from '../../ui/controls';
import { useToast } from '../../ui/Toasts';
import { useFormState } from '../../ui/useFormState';
import { conErrores } from '../destinos/shared';
import { EstadoApiBadge } from '../destinos/EstadoApiBadge';

/**
 * Registra una verificación de la conexión completa (POST /connections/{id}/verifications,
 * permiso verifications.manage). No aplica a sentidos ni alternativas. El backend actualiza
 * el estado actual en la misma operación y asigna el verificador y la fecha.
 */
export function VerificacionConexion({ conexion, estados, onClose, onDone }: { conexion: ConnectionDetailDto; estados: CatalogItemDto[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const formId = useId();
  const f = useFormState({ estado: '', notas: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await f.submit(async (d) => {
      if (!d.estado) throw new GestionError('Revisa los campos marcados.', { estado: 'Selecciona el resultado de la verificación.' });
      await conErrores(() => connectionsService.recordVerification(conexion.id, Number(d.estado), optionalText(d.notas)));
    });
    if (ok) {
      toast('Verificación registrada.');
      onDone();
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
      description={`Conexión: ${connectionLabel(conexion)}`}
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
        <p className="gx-field__hint">
          Estado actual: <EstadoApiBadge status={conexion.verification_status} /> · aplica a la conexión completa, no a un sentido ni a una alternativa.
        </p>
        <fieldset className="gx-choice" aria-invalid={f.errors.estado ? true : undefined} aria-describedby={f.errors.estado ? `${formId}-e` : undefined}>
          <legend className="gx-field__label">
            Resultado <span className="gx-req" aria-hidden="true">*</span>
          </legend>
          <div className="gx-choice__list">
            {estados.map((e) => (
              <label key={e.id} className={`gx-choice__row ${f.values.estado === String(e.id) ? 'is-on' : ''}`}>
                <input type="radio" name="estado" value={e.id} checked={f.values.estado === String(e.id)} onChange={() => f.set('estado', String(e.id))} className="gx-radio" />
                <span>
                  <EstadoApiBadge status={e} />
                  {e.description && <span className="gx-choice__desc">{e.description}</span>}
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
        <TextAreaField label="Notas de verificación" rows={4} maxLength={10000} value={f.values.notas} onChange={(e) => f.set('notas', e.target.value)} error={f.errors.notas} hint="Fuente consultada o motivo del resultado (opcional)." />
        <p className="gx-field__hint">El verificador y la fecha los registra el servidor al guardar.</p>
      </form>
    </Modal>
  );
}
