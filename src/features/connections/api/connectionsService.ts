import { z } from 'zod';
import type { HttpClient } from '../../../services/api/httpClient.ts';
import {
  catalogItemSchema,
  catalogSummarySchema,
  nodeSchema,
  pageSchema,
  type CatalogItemDto,
  type MunicipalityDto,
  type NodeDto,
  type PageDto,
} from '../../territorial-map/api/schemas.ts';
import { createTerritorialMapService } from '../../territorial-map/api/territorialMapService.ts';

/**
 * Conexiones contra el backend real (/api/v1, app/api/v1/endpoints/connections.py). Una
 * conexión une dos nodos existentes; este servicio nunca crea, modifica ni archiva nodos.
 * Las lecturas son públicas; la escritura exige connections.create, connections.update,
 * connections.delete y, para las verificaciones, verifications.manage.
 */

const API = '/api/v1';
const CONNECTIONS = `${API}/connections`;

export const DIRECTIONALITIES = ['DIRECTED', 'UNDIRECTED'] as const;
export type Directionality = (typeof DIRECTIONALITIES)[number];
export const DIRECTIONS = ['FORWARD', 'REVERSE'] as const;
export type Direction = (typeof DIRECTIONS)[number];

// Respuesta completa (TransportOptionResponse): incluye condiciones y descripción, que el
// esquema del mapa no necesita. null significa «sin dato registrado», nunca cero.
export const transportOptionSchema = z.object({
  id: z.number().int(),
  transport_mode: catalogSummarySchema,
  distance_km: z.number().nullable(),
  estimated_time_minutes: z.number().int().nullable(),
  estimated_cost_cop: z.number().nullable(),
  availability: z.string().nullable(),
  conditions: z.string().nullable(),
  description: z.string().nullable(),
});

export const directionSchema = z.object({
  id: z.number().int(),
  direction: z.enum(DIRECTIONS),
  transport_options: z.array(transportOptionSchema),
});

export const connectionDetailSchema = z.object({
  id: z.number().int(),
  origin_node: nodeSchema,
  destination_node: nodeSchema,
  directionality: z.enum(DIRECTIONALITIES),
  verification_status: catalogSummarySchema,
  directions: z.array(directionSchema),
});

export const transportModeSchema = catalogItemSchema.extend({ is_active: z.boolean() });

export const connectionVerificationSchema = z.object({
  id: z.number().int(),
  verification_status: catalogSummarySchema,
  verification_notes: z.string().nullable(),
  verified_by: z.number().int().nullable(),
  verified_at: z.string(),
});

export type TransportOptionDto = z.infer<typeof transportOptionSchema>;
export type DirectionDto = z.infer<typeof directionSchema>;
export type ConnectionDetailDto = z.infer<typeof connectionDetailSchema>;
export type TransportModeDto = z.infer<typeof transportModeSchema>;
export type ConnectionVerificationDto = z.infer<typeof connectionVerificationSchema>;

/** Filtros que acepta GET /connections (ConnectionFilters); un valor vacío no se envía. */
export interface ConnectionFilters {
  originNodeId?: number;
  destinationNodeId?: number;
  /** Nodo de origen o de destino. */
  nodeId?: number;
  /** Un extremo en el municipio o en su propio nodo. */
  municipalityId?: number;
  directionality?: Directionality;
  /** Conexiones con ese medio en al menos uno de sus sentidos. */
  transportModeId?: number;
  verificationStatusId?: number;
  limit: number;
  offset: number;
}

/** TransportOptionCreate; null es «sin dato». */
export interface TransportOptionInput {
  transportModeId: number;
  distanceKm: number | null;
  estimatedTimeMinutes: number | null;
  estimatedCostCop: number | null;
  availability: string | null;
  conditions: string | null;
  description: string | null;
}

export interface DirectionInput {
  direction: Direction;
  options: TransportOptionInput[];
}

export interface ConnectionCreate {
  originNodeId: number;
  destinationNodeId: number;
  directionality: Directionality;
  directions: DirectionInput[];
}

/** ConnectionUpdate: solo nodos y direccionalidad; los sentidos tienen sus endpoints. */
export interface ConnectionUpdate {
  originNodeId?: number;
  destinationNodeId?: number;
  directionality?: Directionality;
}

export interface ConnectionsService {
  list(filters: ConnectionFilters, signal?: AbortSignal): Promise<PageDto<ConnectionDetailDto>>;
  get(id: number, signal?: AbortSignal): Promise<ConnectionDetailDto>;
  create(data: ConnectionCreate): Promise<ConnectionDetailDto>;
  update(id: number, data: ConnectionUpdate): Promise<ConnectionDetailDto>;
  /** Archivado lógico (DELETE): los nodos, sentidos e historial se conservan. */
  archive(id: number): Promise<void>;
  addDirection(id: number, data: DirectionInput): Promise<DirectionDto>;
  /** Solo REVERSE: el backend responde 400 para FORWARD. Borra también sus alternativas. */
  removeDirection(id: number, direction: Direction): Promise<void>;
  addOption(id: number, direction: Direction, data: TransportOptionInput): Promise<TransportOptionDto>;
  /** PATCH parcial: null en un campo opcional lo deja sin dato. */
  updateOption(id: number, direction: Direction, optionId: number, data: TransportOptionInput): Promise<TransportOptionDto>;
  removeOption(id: number, direction: Direction, optionId: number): Promise<void>;
  verifications(id: number, signal?: AbortSignal): Promise<ConnectionVerificationDto[]>;
  recordVerification(id: number, statusId: number, notes: string | null): Promise<ConnectionVerificationDto>;
  transportModes(signal?: AbortSignal): Promise<TransportModeDto[]>;
  verificationStatuses(signal?: AbortSignal): Promise<CatalogItemDto[]>;
  municipalities(signal?: AbortSignal): Promise<MunicipalityDto[]>;
  /** Todos los nodos activos, para elegir los extremos. */
  nodes(signal?: AbortSignal): Promise<NodeDto[]>;
}

export function optionBody(o: TransportOptionInput) {
  return {
    transport_mode_id: o.transportModeId,
    distance_km: o.distanceKm,
    estimated_time_minutes: o.estimatedTimeMinutes,
    estimated_cost_cop: o.estimatedCostCop,
    availability: o.availability,
    conditions: o.conditions,
    description: o.description,
  };
}

export function createConnectionsService(http: HttpClient): ConnectionsService {
  const map = createTerritorialMapService(http);
  const pageOf = pageSchema(connectionDetailSchema);
  const direction = (id: number, d: Direction) => `${CONNECTIONS}/${id}/directions/${d}`;
  const options = (id: number, d: Direction) => `${direction(id, d)}/transport-options`;

  return {
    list: (f, signal) =>
      http.get(CONNECTIONS, {
        schema: pageOf,
        query: {
          origin_node_id: f.originNodeId,
          destination_node_id: f.destinationNodeId,
          node_id: f.nodeId,
          municipality_id: f.municipalityId,
          directionality: f.directionality,
          transport_mode_id: f.transportModeId,
          verification_status_id: f.verificationStatusId,
          limit: f.limit,
          offset: f.offset,
        },
        signal,
      }),
    get: (id, signal) => http.get(`${CONNECTIONS}/${id}`, { schema: connectionDetailSchema, signal }),
    create: (d) =>
      http.request('POST', CONNECTIONS, {
        schema: connectionDetailSchema,
        body: {
          origin_node_id: d.originNodeId,
          destination_node_id: d.destinationNodeId,
          directionality: d.directionality,
          directions: d.directions.map((x) => ({ direction: x.direction, transport_options: x.options.map(optionBody) })),
        },
      }),
    update: (id, d) => {
      // Solo se envían los campos cambiados: el backend rechaza null en ellos.
      const body: Record<string, unknown> = {};
      if (d.originNodeId !== undefined) body.origin_node_id = d.originNodeId;
      if (d.destinationNodeId !== undefined) body.destination_node_id = d.destinationNodeId;
      if (d.directionality !== undefined) body.directionality = d.directionality;
      return http.request('PATCH', `${CONNECTIONS}/${id}`, { schema: connectionDetailSchema, body });
    },
    archive: (id) => http.send('DELETE', `${CONNECTIONS}/${id}`),
    addDirection: (id, d) =>
      http.request('POST', `${CONNECTIONS}/${id}/directions`, {
        schema: directionSchema,
        body: { direction: d.direction, transport_options: d.options.map(optionBody) },
      }),
    removeDirection: (id, d) => http.send('DELETE', direction(id, d)),
    addOption: (id, d, o) => http.request('POST', options(id, d), { schema: transportOptionSchema, body: optionBody(o) }),
    updateOption: (id, d, optionId, o) =>
      http.request('PATCH', `${options(id, d)}/${optionId}`, { schema: transportOptionSchema, body: optionBody(o) }),
    removeOption: (id, d, optionId) => http.send('DELETE', `${options(id, d)}/${optionId}`),
    verifications: (id, signal) =>
      http.get(`${CONNECTIONS}/${id}/verifications`, { schema: z.array(connectionVerificationSchema), signal }),
    recordVerification: (id, statusId, notes) =>
      http.request('POST', `${CONNECTIONS}/${id}/verifications`, {
        schema: connectionVerificationSchema,
        body: { verification_status_id: statusId, verification_notes: notes },
      }),
    transportModes: (signal) => http.get(`${API}/catalogs/transport-modes`, { schema: z.array(transportModeSchema), signal }),
    verificationStatuses: (signal) => http.get(`${API}/catalogs/verification-statuses`, { schema: z.array(catalogItemSchema), signal }),
    municipalities: (signal) => map.listMunicipalities(signal),
    nodes: (signal) => map.listNodes(undefined, signal),
  };
}
