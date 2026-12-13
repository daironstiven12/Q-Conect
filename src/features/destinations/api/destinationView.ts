import type { NodePhotoDto, TouristDestinationDto } from '../../territorial-map/api/schemas.ts';

/**
 * Datos de presentación derivados de la respuesta real del backend. Un valor nulo se
 * muestra como «Sin dato registrado»; nunca se rellena ni se convierte en cero.
 */

export const NO_DATA = 'Sin dato registrado';

/** Código de categoría del backend → clave de los iconos e ilustraciones existentes. */
const ILLUSTRATION_KEYS: Readonly<Record<string, string>> = {
  natural: 'natural',
  cultural: 'cultural',
  historical: 'historica',
  recreational: 'recreativa',
};

export function illustrationKey(categoryCode: string): string | undefined {
  return ILLUSTRATION_KEYS[categoryCode];
}

export const textOrNoData = (value: string | null | undefined): string => (value?.trim() ? value : NO_DATA);

/** Municipio del nodo; un nodo de tipo municipio es su propio municipio. */
export function municipalityName(node: TouristDestinationDto['node']): string | null {
  return node.municipality?.name ?? (node.node_type.code === 'municipality' ? node.name : null);
}

export function hasCoordinates(d: TouristDestinationDto): boolean {
  return d.node.latitude !== null && d.node.longitude !== null;
}

/** «lat, lon» con 6 decimales, o null si el nodo no tiene coordenadas registradas. */
export function coordinatesText(d: TouristDestinationDto): string | null {
  const { latitude, longitude } = d.node;
  if (latitude === null || longitude === null) return null;
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

/** El mapa abre un lugar por el id real del nodo (?nodo=). */
export const mapHref = (d: TouristDestinationDto): string => `/mapa-turistico?nodo=${d.node.id}`;
export const detailHref = (d: Pick<TouristDestinationDto, 'id'>): string => `/destinos/${d.id}`;

/** El backend ya devuelve la principal primero; se ordena igual por si acaso. */
export function orderedPhotos(photos: readonly NodePhotoDto[]): NodePhotoDto[] {
  return [...photos].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
}

export function primaryPhoto(photos: readonly NodePhotoDto[]): NodePhotoDto | null {
  return photos.find((p) => p.is_primary) ?? photos[0] ?? null;
}

/** Texto libre de formulario → valor del contrato: vacío significa «sin dato» (null). */
export function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/** Entero positivo de un parámetro de URL, o undefined si no es válido. */
export function positiveInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/** Total de páginas para un listado paginado (al menos una). */
export function pageCount(total: number, limit: number): number {
  return Math.max(1, Math.ceil(total / limit));
}

/** Nombre comparable: sin tildes, en minúsculas y con espacios simples. */
export function normalizeName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Destino cuyo nombre coincide exactamente (normalizado) con el indicado, solo si es único.
 * Una coincidencia parcial o repetida devuelve null: nunca se elige un destino por aproximación.
 */
export function uniqueByName<T extends { node: { name: string } }>(items: readonly T[], name: string): T | null {
  const wanted = normalizeName(name);
  if (!wanted) return null;
  const matches = items.filter((d) => normalizeName(d.node.name) === wanted);
  return matches.length === 1 ? (matches[0] ?? null) : null;
}

/** Aviso que /destinos muestra al llegar desde un enlace anterior sin coincidencia única. */
export const AVISO_ENLACE_ANTERIOR =
  'El enlace que seguiste usa un identificador anterior y no corresponde a un único destino registrado. Estos son los resultados de buscar su nombre.';

/**
 * Departamento del nodo según GET /municipalities (MunicipalityResponse.department): el
 * municipio del nodo o, si el nodo es un municipio, el propio. null si no se puede saber.
 */
export function departmentName(
  node: TouristDestinationDto['node'],
  municipalities: readonly { id: number; node_id: number; department: { name: string } }[],
): string | null {
  const own = node.municipality?.id;
  const match = municipalities.find((m) => (own !== undefined ? m.id === own : m.node_id === node.id));
  return match?.department.name ?? null;
}
