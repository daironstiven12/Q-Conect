import type { Coordinates, MapConnection, MapPlace, TransportLeg } from './types.ts';

const EARTH_RADIUS_KM = 6371;

/** Distancia en línea recta (haversine). Solo sirve para definir la zona visible, no recorridos. */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * Zona de exploración inicial: los lugares del municipio de referencia y los de otros municipios
 * cuyas coordenadas registradas quedan a menos de `radiusKm` de algún lugar del municipio.
 * Se apoya solo en datos del backend: pertenencia administrativa y coordenadas válidas.
 */
export function explorationZone(
  places: readonly MapPlace[],
  referenceMunicipalityId: number,
  radiusKm: number,
): ReadonlySet<number> {
  const inReference = places.filter((place) => place.municipalityId === referenceMunicipalityId);
  const anchors = inReference.flatMap((place) => (place.coordinates ? [place.coordinates] : []));
  const zone = new Set(inReference.map((place) => place.nodeId));
  for (const place of places) {
    const coordinates = place.coordinates;
    if (zone.has(place.nodeId) || !coordinates) continue;
    if (anchors.some((anchor) => distanceKm(anchor, coordinates) <= radiusKm)) {
      zone.add(place.nodeId);
    }
  }
  return zone;
}

/** Tramo registrado que sale del municipio de referencia hacia el lugar consultado. */
export interface ReferenceLeg {
  readonly connectionId: number;
  readonly fromNodeId: number;
  readonly fromName: string;
  readonly direction: string;
  readonly directionality: string;
  readonly options: readonly TransportLeg[];
}

/**
 * Conexiones registradas que llegan al lugar desde un nodo del municipio de referencia.
 * Solo se usan los sentidos que existen en el backend con alguna alternativa de transporte:
 * una conexión sin sentido de regreso no se recorre al revés. No calcula rutas de varios tramos.
 */
export function legsFromReference(
  connections: readonly MapConnection[],
  places: readonly MapPlace[],
  referenceMunicipalityId: number,
  targetNodeId: number,
): ReferenceLeg[] {
  const byId = new Map(places.map((place) => [place.nodeId, place]));
  const legs: ReferenceLeg[] = [];
  for (const connection of connections) {
    for (const sense of connection.senses) {
      if (sense.toNodeId !== targetNodeId || sense.options.length === 0) continue;
      const from = byId.get(sense.fromNodeId);
      if (from?.municipalityId !== referenceMunicipalityId) continue;
      legs.push({
        connectionId: connection.id,
        fromNodeId: from.nodeId,
        fromName: from.name,
        direction: sense.direction,
        directionality: connection.directionality,
        options: sense.options,
      });
    }
  }
  return legs;
}
