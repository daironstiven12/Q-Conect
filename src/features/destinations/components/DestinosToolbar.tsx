import { ChevronDown, LayoutGrid, ShieldCheck } from 'lucide-react';
import { CategoryIcon } from '../../territorial-map/components/categoryVisuals';
import type { FilterOption } from './DestinosSearchBar';

interface Props {
  /** Código de categoría activo, o '' para todas. */
  category: string;
  categories: readonly FilterOption[];
  onCategoryChange: (v: string) => void;
  /** Total que informa el backend para los filtros aplicados. */
  count: number | null;
  /** Código del estado de verificación, o '' para todos. */
  verification: string;
  verifications: readonly FilterOption[];
  onVerificationChange: (v: string) => void;
}

/**
 * Chips de categoría, total de resultados y filtro por estado de verificación. El backend no
 * ofrece orden configurable: los destinos llegan ordenados por nombre.
 */
export function DestinosToolbar({ category, categories, onCategoryChange, count, verification, verifications, onVerificationChange }: Props) {
  const chips: FilterOption[] = [{ value: '', label: 'Todos' }, ...categories];
  return (
    <div className="dz-toolbar">
      <div className="dz-chips" role="group" aria-label="Filtrar por categoría">
        {chips.map((c) => {
          const active = category === c.value;
          return (
            <button key={c.value || 'todas'} type="button" className={`dz-chip${active ? ' is-active' : ''}`} aria-pressed={active} onClick={() => onCategoryChange(c.value)}>
              {c.value ? <CategoryIcon code={c.value} size={17} /> : <LayoutGrid size={17} aria-hidden="true" />}
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="dz-toolbar__meta">
        <p className="dz-count" role="status" aria-live="polite">
          {count === null ? (
            'Cargando destinos…'
          ) : (
            <>
              <strong>{count}</strong> {count === 1 ? 'destino encontrado' : 'destinos encontrados'}
              {/* Orden que aplica el backend; el listado no admite otro orden. */}
              {count > 1 && ' · por nombre (A–Z)'}
            </>
          )}
        </p>
        <label className="dz-sort">
          <span className="visually-hidden">Filtrar por estado de verificación</span>
          <ShieldCheck size={16} aria-hidden="true" className="dz-sort__icon" />
          <select value={verification} onChange={(e) => onVerificationChange(e.target.value)}>
            <option value="">Toda verificación</option>
            {verifications.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" className="dz-sort__chevron" />
        </label>
      </div>
    </div>
  );
}
