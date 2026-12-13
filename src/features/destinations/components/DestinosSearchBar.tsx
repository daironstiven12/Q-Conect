import type { FormEvent } from 'react';
import { ArrowRight, ChevronDown, LayoutGrid, MapPin, Search, X } from 'lucide-react';

export interface FilterOption {
  value: string;
  label: string;
}

interface Props {
  draft: string;
  onDraftChange: (v: string) => void;
  onSubmit: () => void;
  /** Id del municipio en el backend, o '' para todos. */
  municipio: string;
  municipios: readonly FilterOption[];
  onMunicipioChange: (v: string) => void;
  /** Código de la categoría en el backend, o '' para todas. */
  category: string;
  categories: readonly FilterOption[];
  onCategoryChange: (v: string) => void;
}

/** Búsqueda por nombre (al enviar) y selectores de municipio y categoría (al cambiar). */
export function DestinosSearchBar({ draft, onDraftChange, onSubmit, municipio, municipios, onMunicipioChange, category, categories, onCategoryChange }: Props) {
  function submit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form className="dz-search" role="search" aria-label="Buscar destinos" onSubmit={submit}>
      <label className="dz-search__field dz-search__field--text">
        <span className="visually-hidden">Buscar destino por nombre</span>
        <Search size={19} aria-hidden="true" className="dz-search__icon" />
        <input
          type="search"
          value={draft}
          maxLength={150}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder="Buscar destino por nombre…"
          autoComplete="off"
          enterKeyHint="search"
        />
        {draft && (
          <button type="button" className="dz-search__clear" onClick={() => onDraftChange('')} aria-label="Borrar texto de búsqueda">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </label>

      <label className="dz-search__field dz-search__field--select">
        <span className="visually-hidden">Municipio</span>
        <MapPin size={18} aria-hidden="true" className="dz-search__icon" />
        <select value={municipio} onChange={(e) => onMunicipioChange(e.target.value)}>
          <option value="">Todos los municipios</option>
          {municipios.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <ChevronDown size={18} aria-hidden="true" className="dz-search__chevron" />
      </label>

      <label className="dz-search__field dz-search__field--select">
        <span className="visually-hidden">Categoría</span>
        <LayoutGrid size={18} aria-hidden="true" className="dz-search__icon" />
        <select value={category} onChange={(e) => onCategoryChange(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <ChevronDown size={18} aria-hidden="true" className="dz-search__chevron" />
      </label>

      <button type="submit" className="dz-search__submit">
        Buscar <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
