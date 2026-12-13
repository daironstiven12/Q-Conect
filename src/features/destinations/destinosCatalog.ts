/**
 * Presentación de la página Destinos a partir de la respuesta real del backend
 * (GET /tourist-destinations). No completa datos: lo que falta se muestra como tal.
 */
import type { TouristDestinationDto } from '../territorial-map/api/schemas.ts';
import { hasCoordinates, illustrationKey, mapHref, municipalityName, primaryPhoto } from './api/destinationView.ts';

/** Si el nodo tiene coordenadas registradas aparece en el mapa; si no, no. */
export type MapStatus = 'exacta' | 'sin-ubicacion';

export const MAP_STATUS_LABELS: Record<MapStatus, string> = {
  exacta: 'En el mapa',
  'sin-ubicacion': 'Sin coordenadas registradas',
};

/** Destinos por página en el listado público. */
export const PAGE_SIZE = 12;

export interface DestinoCardData {
  readonly id: number;
  readonly nombre: string;
  /** null cuando el nodo no tiene municipio registrado. */
  readonly municipio: string | null;
  readonly categoryCode: string;
  readonly categoryLabel: string;
  /** Clave de la ilustración de la categoría, si existe. */
  readonly illustration: string | undefined;
  readonly descripcion: string | null;
  readonly imageSrc: string | null;
  readonly mapStatus: MapStatus;
  readonly mapHref: string;
  readonly destination: TouristDestinationDto;
}

export function toCard(d: TouristDestinationDto, photoUrl: (url: { url: string }) => string): DestinoCardData {
  const photo = primaryPhoto(d.photos);
  return {
    id: d.id,
    nombre: d.node.name,
    municipio: municipalityName(d.node),
    categoryCode: d.category.code,
    categoryLabel: d.category.name,
    illustration: illustrationKey(d.category.code),
    descripcion: d.description,
    imageSrc: photo ? photoUrl(photo) : null,
    mapStatus: hasCoordinates(d) ? 'exacta' : 'sin-ubicacion',
    mapHref: mapHref(d),
    destination: d,
  };
}
