import { z } from 'zod';
import type { HttpClient } from '../../../services/api/httpClient.ts';
import {
  catalogItemSchema,
  catalogSummarySchema,
  nodePhotoSchema,
  pageSchema,
  touristDestinationSchema,
  type CatalogItemDto,
  type MunicipalityDto,
  type NodeDto,
  type NodePhotoDto,
  type PageDto,
  type TouristDestinationDto,
} from '../../territorial-map/api/schemas.ts';
import { createTerritorialMapService } from '../../territorial-map/api/territorialMapService.ts';

/**
 * Destinos turísticos contra el backend real (/api/v1). Un destino es el perfil turístico
 * de un nodo existente: este servicio nunca crea, modifica ni archiva nodos ni conexiones.
 * Las lecturas son públicas; la escritura exige los permisos nodes.* y verifications.manage.
 */

const API = '/api/v1';
const DESTINATIONS = `${API}/tourist-destinations`;

/** Tamaño de página máximo que admite el backend (MAX_PAGE_SIZE). */
export const MAX_PAGE_SIZE = 200;

export const verificationSchema = z.object({
  id: z.number().int(),
  verification_status: catalogSummarySchema,
  verification_notes: z.string().nullable(),
  verified_by: z.number().int().nullable(),
  verified_at: z.string(),
});
export type DestinationVerificationDto = z.infer<typeof verificationSchema>;

/** Filtros que acepta GET /tourist-destinations; un valor vacío no se envía. */
export interface DestinationFilters {
  name?: string;
  categoryId?: number;
  municipalityId?: number;
  verificationStatusId?: number;
  limit: number;
  offset: number;
}

export interface DestinationCreate {
  nodeId: number;
  categoryId: number;
  description: string | null;
  additionalObservations: string | null;
}

/** Solo los campos que admite el PATCH del backend; null borra el texto. */
export interface DestinationUpdate {
  categoryId?: number;
  description?: string | null;
  additionalObservations?: string | null;
}

export interface PhotoUpload {
  file: File;
  description: string | null;
  isPrimary: boolean;
}

export interface PhotoUpdate {
  description?: string | null;
  isPrimary?: boolean;
}

export interface DestinationsService {
  list(filters: DestinationFilters, signal?: AbortSignal): Promise<PageDto<TouristDestinationDto>>;
  get(id: number, signal?: AbortSignal): Promise<TouristDestinationDto>;
  /** Todos los destinos activos, para saber qué nodos ya tienen perfil. */
  listAll(signal?: AbortSignal): Promise<TouristDestinationDto[]>;
  create(data: DestinationCreate): Promise<TouristDestinationDto>;
  update(id: number, data: DestinationUpdate): Promise<TouristDestinationDto>;
  /** Archivado lógico (DELETE): el nodo y sus fotografías no cambian. */
  archive(id: number): Promise<void>;
  categories(signal?: AbortSignal): Promise<CatalogItemDto[]>;
  verificationStatuses(signal?: AbortSignal): Promise<CatalogItemDto[]>;
  municipalities(signal?: AbortSignal): Promise<MunicipalityDto[]>;
  nodes(signal?: AbortSignal): Promise<NodeDto[]>;
  photos(nodeId: number, signal?: AbortSignal): Promise<NodePhotoDto[]>;
  uploadPhoto(nodeId: number, data: PhotoUpload): Promise<NodePhotoDto>;
  updatePhoto(nodeId: number, photoId: number, data: PhotoUpdate): Promise<NodePhotoDto>;
  deletePhoto(nodeId: number, photoId: number): Promise<void>;
  verifications(id: number, signal?: AbortSignal): Promise<DestinationVerificationDto[]>;
  recordVerification(id: number, statusId: number, notes: string | null): Promise<DestinationVerificationDto>;
  /** URL absoluta de la imagen (photo.url es una ruta del backend). */
  photoUrl(photo: Pick<NodePhotoDto, 'url'>): string;
}

export function createDestinationsService(http: HttpClient): DestinationsService {
  const map = createTerritorialMapService(http);
  const pageOf = pageSchema(touristDestinationSchema);

  return {
    list: (f, signal) =>
      http.get(DESTINATIONS, {
        schema: pageOf,
        query: {
          name: f.name?.trim() || undefined,
          category_id: f.categoryId,
          municipality_id: f.municipalityId,
          verification_status_id: f.verificationStatusId,
          limit: f.limit,
          offset: f.offset,
        },
        signal,
      }),
    get: (id, signal) => http.get(`${DESTINATIONS}/${id}`, { schema: touristDestinationSchema, signal }),
    listAll: (signal) => map.listTouristDestinations(undefined, signal),
    create: (d) =>
      http.request('POST', DESTINATIONS, {
        schema: touristDestinationSchema,
        body: {
          node_id: d.nodeId,
          category_id: d.categoryId,
          description: d.description,
          additional_observations: d.additionalObservations,
        },
      }),
    update: (id, d) => {
      const body: Record<string, unknown> = {};
      if (d.categoryId !== undefined) body.category_id = d.categoryId;
      if (d.description !== undefined) body.description = d.description;
      if (d.additionalObservations !== undefined) body.additional_observations = d.additionalObservations;
      return http.request('PATCH', `${DESTINATIONS}/${id}`, { schema: touristDestinationSchema, body });
    },
    archive: (id) => http.send('DELETE', `${DESTINATIONS}/${id}`),
    categories: (signal) => map.listDestinationCategories(signal),
    verificationStatuses: (signal) =>
      http.get(`${API}/catalogs/verification-statuses`, { schema: z.array(catalogItemSchema), signal }),
    municipalities: (signal) => map.listMunicipalities(signal),
    nodes: (signal) => map.listNodes(undefined, signal),
    photos: (nodeId, signal) => map.listNodePhotos(nodeId, signal),
    uploadPhoto: (nodeId, d) => {
      const form = new FormData();
      form.append('file', d.file);
      if (d.description) form.append('description', d.description);
      form.append('is_primary', String(d.isPrimary));
      return http.request('POST', `${API}/nodes/${nodeId}/photos`, { schema: nodePhotoSchema, body: form });
    },
    updatePhoto: (nodeId, photoId, d) => {
      const body: Record<string, unknown> = {};
      if (d.description !== undefined) body.description = d.description;
      if (d.isPrimary !== undefined) body.is_primary = d.isPrimary;
      return http.request('PATCH', `${API}/nodes/${nodeId}/photos/${photoId}`, { schema: nodePhotoSchema, body });
    },
    deletePhoto: (nodeId, photoId) => http.send('DELETE', `${API}/nodes/${nodeId}/photos/${photoId}`),
    verifications: (id, signal) =>
      http.get(`${DESTINATIONS}/${id}/verifications`, { schema: z.array(verificationSchema), signal }),
    recordVerification: (id, statusId, notes) =>
      http.request('POST', `${DESTINATIONS}/${id}/verifications`, {
        schema: verificationSchema,
        body: { verification_status_id: statusId, verification_notes: notes },
      }),
    photoUrl: (photo) => http.resolveUrl(photo.url),
  };
}
