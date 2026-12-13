import type { Feature, FeatureCollection, Point } from 'geojson';
import type { MapPlace } from './types.ts';

/** Variante visual del marcador; la capa de MapLibre elige color y tamaño con ella. */
export type MarkerVariant = 'municipality' | 'destination' | 'place';

export interface PlaceFeatureProperties {
  nodeId: number;
  name: string;
  variant: MarkerVariant;
}

export function markerVariant(place: MapPlace): MarkerVariant {
  if (place.kind === 'municipality') return 'municipality';
  return place.destination ? 'destination' : 'place';
}

/**
 * Convierte los lugares con ubicación válida en puntos GeoJSON. `excludeIds` deja fuera los
 * lugares que el mapa dibuja aparte, sin agrupar (el seleccionado y los extremos de un recorrido).
 * GeoJSON ordena las coordenadas como [longitud, latitud], al revés que el backend.
 */
export function toFeatureCollection(
  places: readonly MapPlace[],
  excludeIds: ReadonlySet<number> = new Set(),
): FeatureCollection<Point, PlaceFeatureProperties> {
  const features: Feature<Point, PlaceFeatureProperties>[] = [];
  for (const place of places) {
    if (!place.coordinates || excludeIds.has(place.nodeId)) continue;
    features.push({
      type: 'Feature',
      id: place.nodeId,
      geometry: {
        type: 'Point',
        coordinates: [place.coordinates.longitude, place.coordinates.latitude],
      },
      properties: { nodeId: place.nodeId, name: place.name, variant: markerVariant(place) },
    });
  }
  return { type: 'FeatureCollection', features };
}
