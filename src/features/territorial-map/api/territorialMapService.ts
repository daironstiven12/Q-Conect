import { z } from 'zod';
import type { HttpClient } from '../../../services/api/httpClient.ts';
import {
  catalogItemSchema,
  connectionSchema,
  municipalitySchema,
  nodePhotoSchema,
  nodeSchema,
  pageSchema,
  touristDestinationSchema,
  type CatalogItemDto,
  type ConnectionDto,
  type MunicipalityDto,
  type NodeDto,
  type NodePhotoDto,
  type TouristDestinationDto,
} from './schemas.ts';

const API = '/api/v1';
/** Máximo que admite el backend por página (MAX_PAGE_SIZE). */
export const PAGE_LIMIT = 200;
/** Límite defensivo de páginas por consulta, para no recorrer sin fin un listado mal paginado. */
const MAX_PAGES = 50;

/** Endpoints públicos (GET sin autenticación) que usa el mapa. */
export interface TerritorialMapService {
  listMunicipalities(signal?: AbortSignal): Promise<MunicipalityDto[]>;
  /** Sin municipio, los listados cubren todo el sistema. */
  listNodes(municipalityId?: number, signal?: AbortSignal): Promise<NodeDto[]>;
  listTouristDestinations(
    municipalityId?: number,
    signal?: AbortSignal,
  ): Promise<TouristDestinationDto[]>;
  listConnections(municipalityId?: number, signal?: AbortSignal): Promise<ConnectionDto[]>;
  listDestinationCategories(signal?: AbortSignal): Promise<CatalogItemDto[]>;
  listNodePhotos(nodeId: number, signal?: AbortSignal): Promise<NodePhotoDto[]>;
  resolveUrl(path: string): string;
}

export function createTerritorialMapService(http: HttpClient): TerritorialMapService {
  /** Recorre las páginas de un listado paginado hasta reunir `total` registros. */
  async function listAll<T>(
    path: string,
    item: z.ZodType<T>,
    query: Record<string, number>,
    signal?: AbortSignal,
  ): Promise<T[]> {
    const schema = pageSchema(item);
    const items: T[] = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const result = await http.get(path, {
        schema,
        query: { ...query, limit: PAGE_LIMIT, offset: page * PAGE_LIMIT },
        signal,
      });
      items.push(...result.items);
      if (result.items.length === 0 || items.length >= result.total) break;
    }
    return items;
  }

  const byMunicipality = (municipalityId?: number): Record<string, number> =>
    municipalityId === undefined ? {} : { municipality_id: municipalityId };

  return {
    listMunicipalities: (signal) =>
      listAll(`${API}/municipalities`, municipalitySchema, {}, signal),
    // El listado de nodos por municipio no incluye el nodo del propio municipio.
    listNodes: (municipalityId, signal) =>
      listAll(`${API}/nodes`, nodeSchema, byMunicipality(municipalityId), signal),
    // Incluye los destinos del municipio y el perfil turístico del propio municipio, si existe.
    listTouristDestinations: (municipalityId, signal) =>
      listAll(
        `${API}/tourist-destinations`,
        touristDestinationSchema,
        byMunicipality(municipalityId),
        signal,
      ),
    listConnections: (municipalityId, signal) =>
      listAll(`${API}/connections`, connectionSchema, byMunicipality(municipalityId), signal),
    listDestinationCategories: (signal) =>
      http.get(`${API}/catalogs/destination-categories`, {
        schema: z.array(catalogItemSchema),
        signal,
      }),
    listNodePhotos: (nodeId, signal) =>
      http.get(`${API}/nodes/${nodeId}/photos`, { schema: z.array(nodePhotoSchema), signal }),
    resolveUrl: (path) => http.resolveUrl(path),
  };
}
