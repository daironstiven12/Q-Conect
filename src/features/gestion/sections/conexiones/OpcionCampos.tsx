import type { OptionDraft, TransportModeDto } from '../../../connections/api';
import { LIMITS } from '../../../connections/api';
import { NumberField, SelectField, TextAreaField, TextField } from '../../ui/controls';

/**
 * Campos de una alternativa de transporte (TransportOptionCreate). Un campo vacío es «sin
 * dato» y se envía como null; 0 es un valor registrado. Los medios inactivos no se ofrecen,
 * salvo el que ya tiene la alternativa.
 */
export function OpcionCampos({ draft, onChange, errors, modes, takenModeIds }: {
  draft: OptionDraft;
  onChange: (patch: Partial<OptionDraft>) => void;
  errors: Record<string, string>;
  modes: readonly TransportModeDto[];
  /** Medios que ya usa otra alternativa del mismo sentido. */
  takenModeIds: readonly string[];
}) {
  const visibles = modes.filter((m) => m.is_active || String(m.id) === draft.transportModeId);
  return (
    <>
      <div className="gx-grid gx-grid--4">
        <SelectField label="Medio de transporte" required value={draft.transportModeId} onChange={(e) => onChange({ transportModeId: e.target.value })} error={errors.modo}>
          <option value="">Selecciona…</option>
          {visibles.map((m) => (
            <option key={m.id} value={m.id} disabled={takenModeIds.includes(String(m.id))}>
              {m.name}
              {m.is_active ? '' : ' (inactivo)'}
              {takenModeIds.includes(String(m.id)) ? ' · ya usado en este sentido' : ''}
            </option>
          ))}
        </SelectField>
        <NumberField label="Distancia (km)" min={0} step={0.01} value={draft.distanceKm} onValue={(v) => onChange({ distanceKm: v })} error={errors.distancia} />
        <NumberField label="Tiempo (min)" min={0} step={1} inputMode="numeric" value={draft.estimatedTimeMinutes} onValue={(v) => onChange({ estimatedTimeMinutes: v })} error={errors.tiempo} />
        <NumberField label="Costo (COP)" min={0} step={0.01} value={draft.estimatedCostCop} onValue={(v) => onChange({ estimatedCostCop: v })} error={errors.costo} />
      </div>
      <div className="gx-grid gx-grid--2">
        <TextField label="Disponibilidad" maxLength={LIMITS.availability} value={draft.availability} onChange={(e) => onChange({ availability: e.target.value })} error={errors.disponibilidad} hint="Ej.: diaria, fines de semana. No es un estado de verificación." />
        <TextAreaField label="Condiciones del recorrido" rows={2} maxLength={LIMITS.text} value={draft.conditions} onChange={(e) => onChange({ conditions: e.target.value })} error={errors.condiciones} />
      </div>
      <TextAreaField label="Descripción" rows={2} maxLength={LIMITS.text} value={draft.description} onChange={(e) => onChange({ description: e.target.value })} error={errors.descripcion} />
    </>
  );
}
