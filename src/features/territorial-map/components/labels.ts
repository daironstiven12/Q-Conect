import type { LocationStatus, MapPlace } from '../model/types';

export const NO_DATA = 'Sin dato registrado';

/** Un municipio con perfil turístico sigue presentándose como municipio. */
export function kindLabel(place: MapPlace): string {
  if (place.kind === 'municipality') return 'Municipio';
  if (place.destination) return 'Destino turístico';
  return place.nodeType.name;
}

export const LOCATION_LABELS: Record<LocationStatus, string> = {
  valid: 'Con ubicación',
  missing: 'Sin coordenadas registradas',
  invalid: 'Coordenadas no válidas',
};
