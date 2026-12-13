import type {
  ConnectionDto,
  MunicipalityDto,
  NodeDto,
  NodePhotoDto,
  TouristDestinationDto,
} from '../api/schemas.ts';
import type {
  ConnectionSense,
  Coordinates,
  DestinationProfile,
  LocationStatus,
  MapConnection,
  MapPhoto,
  MapPlace,
  ReferenceMunicipality,
} from './types.ts';

export const MUNICIPALITY_NODE_TYPE = 'municipality';

/**
 * Valida un par de coordenadas del backend. Exige ambos valores, finitos y dentro de rango;
 * no corrige ni aproxima: un valor dudoso deja el lugar fuera del mapa, pero no de la lista.
 */
export function toCoordinates(
  latitude: number | null,
  longitude: number | null,
): { coordinates: Coordinates | null; status: LocationStatus } {
  if (latitude === null || longitude === null) return { coordinates: null, status: 'missing' };
  const valid =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
  return valid
    ? { coordinates: { latitude, longitude }, status: 'valid' }
    : { coordinates: null, status: 'invalid' };
}

/** Principal primero; luego por antigüedad, como las entrega el backend. */
export function toMapPhotos(
  photos: readonly NodePhotoDto[],
  resolveUrl: (path: string) => string,
): MapPhoto[] {
  return [...photos]
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
    .map((photo) => ({
      id: photo.id,
      url: resolveUrl(photo.url),
      description: photo.description,
      isPrimary: photo.is_primary,
    }));
}

function toProfile(destination: TouristDestinationDto): DestinationProfile {
  return {
    id: destination.id,
    category: { code: destination.category.code, name: destination.category.name },
    verification: {
      code: destination.verification_status.code,
      name: destination.verification_status.name,
    },
    description: destination.description,
    observations: destination.additional_observations,
  };
}

export function toReferenceMunicipality(municipality: MunicipalityDto): ReferenceMunicipality {
  return {
    id: municipality.id,
    nodeId: municipality.node_id,
    name: municipality.name,
    divipolaCode: municipality.divipola_code,
  };
}

/**
 * Reúne en una sola lista los nodos de los municipios, los demás nodos y los perfiles turísticos.
 * Un nodo con perfil turístico conserva su tipo (un municipio sigue siendo municipio) y
 * ningún registro se descarta por no tener coordenadas, fotografías o perfil.
 */
export function buildPlaces(
  municipalities: readonly MunicipalityDto[],
  nodes: readonly NodeDto[],
  destinations: readonly TouristDestinationDto[],
  resolveUrl: (path: string) => string,
): MapPlace[] {
  const destinationsByNode = new Map(destinations.map((item) => [item.node.id, item]));
  const places = new Map<number, MapPlace>();

  for (const municipality of municipalities) {
    const location = toCoordinates(municipality.latitude, municipality.longitude);
    const profile = destinationsByNode.get(municipality.node_id);
    places.set(municipality.node_id, {
      nodeId: municipality.node_id,
      name: municipality.name,
      kind: 'municipality',
      nodeType: { code: MUNICIPALITY_NODE_TYPE, name: 'Municipio' },
      municipalityId: municipality.id,
      municipalityName: municipality.name,
      locationReference: municipality.location_reference,
      coordinates: location.coordinates,
      locationStatus: location.status,
      destination: profile ? toProfile(profile) : null,
      photos: profile ? toMapPhotos(profile.photos, resolveUrl) : [],
    });
  }

  // Los destinos llegan con su nodo completo: se cubren aunque el listado de nodos no los traiga.
  const allNodes = [...nodes, ...destinations.map((item) => item.node)];
  for (const node of allNodes) {
    if (places.has(node.id)) continue;
    const location = toCoordinates(node.latitude, node.longitude);
    const profile = destinationsByNode.get(node.id);
    places.set(node.id, {
      nodeId: node.id,
      name: node.name,
      kind: node.node_type.code === MUNICIPALITY_NODE_TYPE ? 'municipality' : 'place',
      nodeType: { code: node.node_type.code, name: node.node_type.name },
      municipalityId: node.municipality?.id ?? null,
      municipalityName: node.municipality?.name ?? null,
      locationReference: node.location_reference,
      coordinates: location.coordinates,
      locationStatus: location.status,
      destination: profile ? toProfile(profile) : null,
      photos: profile ? toMapPhotos(profile.photos, resolveUrl) : [],
    });
  }
  return [...places.values()];
}

export function toMapConnection(connection: ConnectionDto): MapConnection {
  const originId = connection.origin_node.id;
  const destinationId = connection.destination_node.id;
  const senses: ConnectionSense[] = connection.directions.map((direction) => {
    const reverse = direction.direction.toUpperCase() === 'REVERSE';
    return {
      direction: direction.direction.toUpperCase(),
      fromNodeId: reverse ? destinationId : originId,
      toNodeId: reverse ? originId : destinationId,
      options: direction.transport_options.map((option) => ({
        mode: { code: option.transport_mode.code, name: option.transport_mode.name },
        distanceKm: option.distance_km,
        timeMinutes: option.estimated_time_minutes,
        costCop: option.estimated_cost_cop,
        availability: option.availability,
      })),
    };
  });
  const modes = new Set(senses.flatMap((sense) => sense.options.map((option) => option.mode.name)));
  return {
    id: connection.id,
    originNodeId: originId,
    destinationNodeId: destinationId,
    originName: connection.origin_node.name,
    destinationName: connection.destination_node.name,
    directionality: connection.directionality,
    transportModes: [...modes],
    senses,
    verification: {
      code: connection.verification_status.code,
      name: connection.verification_status.name,
    },
  };
}

export interface PlaceSummary {
  total: number;
  withCoordinates: number;
  withoutCoordinates: number;
  invalidCoordinates: number;
  touristDestinations: number;
  photos: number;
}

export function summarizePlaces(places: readonly MapPlace[]): PlaceSummary {
  return {
    total: places.length,
    withCoordinates: places.filter((place) => place.locationStatus === 'valid').length,
    withoutCoordinates: places.filter((place) => place.locationStatus === 'missing').length,
    invalidCoordinates: places.filter((place) => place.locationStatus === 'invalid').length,
    touristDestinations: places.filter((place) => place.destination !== null).length,
    photos: places.reduce((count, place) => count + place.photos.length, 0),
  };
}
