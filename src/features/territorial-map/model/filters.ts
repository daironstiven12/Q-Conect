import type { MapPlace } from './types.ts';

export type KindFilter = 'municipality' | 'destination' | 'other';
export type PlaceOrder = 'default' | 'name-asc' | 'name-desc';
/** `zone`: Quibdó y alrededores; `all`: todo lo registrado en el sistema. */
export type ScopeFilter = 'zone' | 'all';

export interface PlaceFilters {
  query: string;
  categoryCode: string | null;
  /** null muestra todos los tipos de lugar; por defecto solo destinos turísticos. */
  kind: KindFilter | null;
  verificationCode: string | null;
  onlyWithLocation: boolean;
  scope: ScopeFilter;
  municipalityId: number | null;
}

export const EMPTY_FILTERS: PlaceFilters = {
  query: '',
  categoryCode: null,
  kind: 'destination',
  verificationCode: null,
  onlyWithLocation: false,
  scope: 'zone',
  municipalityId: null,
};

/** Minúsculas y sin tildes, para buscar "quibdo" y encontrar "Quibdó". */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function matchesKind(place: MapPlace, kind: KindFilter): boolean {
  if (kind === 'municipality') return place.kind === 'municipality';
  if (kind === 'destination') return place.destination !== null;
  return place.kind !== 'municipality' && place.destination === null;
}

/** Busca en el nombre, la categoría y el municipio. */
function matchesQuery(place: MapPlace, query: string): boolean {
  return [place.name, place.destination?.category.name, place.municipalityName].some(
    (text) => text && normalizeText(text).includes(query),
  );
}

/**
 * Aplica los filtros. La zona de exploración solo limita la vista por defecto: una búsqueda
 * o un municipio elegido explícitamente alcanzan cualquier lugar del sistema.
 */
export function filterPlaces(
  places: readonly MapPlace[],
  filters: PlaceFilters,
  zone: ReadonlySet<number>,
): MapPlace[] {
  const query = normalizeText(filters.query);
  const limitToZone = filters.scope === 'zone' && !query && filters.municipalityId === null;
  return places.filter(
    (place) =>
      (!limitToZone || zone.has(place.nodeId)) &&
      (!query || matchesQuery(place, query)) &&
      (filters.municipalityId === null || place.municipalityId === filters.municipalityId) &&
      (!filters.categoryCode || place.destination?.category.code === filters.categoryCode) &&
      (!filters.kind || matchesKind(place, filters.kind)) &&
      (!filters.verificationCode ||
        place.destination?.verification.code === filters.verificationCode) &&
      (!filters.onlyWithLocation || place.locationStatus === 'valid'),
  );
}

export function sortPlaces(places: readonly MapPlace[], order: PlaceOrder): MapPlace[] {
  if (order === 'default') return [...places];
  const sorted = [...places].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return order === 'name-desc' ? sorted.reverse() : sorted;
}

export function hasActiveFilters(filters: PlaceFilters): boolean {
  return (Object.keys(EMPTY_FILTERS) as (keyof PlaceFilters)[]).some(
    (key) => filters[key] !== EMPTY_FILTERS[key],
  );
}
