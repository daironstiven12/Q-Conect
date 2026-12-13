import { z } from 'zod';

/**
 * Esquemas de las respuestas públicas del backend (FastAPI, /api/v1).
 * Reflejan app/schemas del backend; solo validan lo que el mapa usa y toleran campos nuevos.
 */

export const catalogSummarySchema = z.object({
  id: z.number().int(),
  code: z.string(),
  name: z.string(),
});

export const catalogItemSchema = catalogSummarySchema.extend({
  description: z.string().nullable(),
});

// El backend serializa Decimal como número; null significa "sin coordenadas registradas".
const coordinate = z.number().nullable();

export const nodeSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  node_type: catalogSummarySchema,
  municipality: z
    .object({ id: z.number().int(), name: z.string(), divipola_code: z.string() })
    .nullable(),
  location_reference: z.string().nullable(),
  latitude: coordinate,
  longitude: coordinate,
  altitude: z.number().nullable(),
  gps_precision: z.number().nullable(),
});

export const municipalitySchema = z.object({
  id: z.number().int(),
  node_id: z.number().int(),
  name: z.string(),
  divipola_code: z.string(),
  department: z.object({ id: z.number().int(), code: z.string().nullable(), name: z.string() }),
  location_reference: z.string().nullable(),
  latitude: coordinate,
  longitude: coordinate,
  altitude: z.number().nullable(),
  gps_precision: z.number().nullable(),
});

export const nodePhotoSchema = z.object({
  id: z.number().int(),
  node_id: z.number().int(),
  // Ruta relativa al backend (/api/v1/nodes/{id}/photos/{id}/content).
  url: z.string(),
  mime_type: z.string(),
  file_size_bytes: z.number().int(),
  description: z.string().nullable(),
  is_primary: z.boolean(),
  created_at: z.string(),
});

export const touristDestinationSchema = z.object({
  id: z.number().int(),
  node: nodeSchema,
  category: catalogSummarySchema,
  description: z.string().nullable(),
  additional_observations: z.string().nullable(),
  verification_status: catalogSummarySchema,
  photos: z.array(nodePhotoSchema),
});

export const connectionSchema = z.object({
  id: z.number().int(),
  origin_node: nodeSchema,
  destination_node: nodeSchema,
  directionality: z.string(),
  verification_status: catalogSummarySchema,
  directions: z.array(
    z.object({
      id: z.number().int(),
      direction: z.string(),
      // null significa "sin dato registrado"; nunca se interpreta como cero.
      transport_options: z.array(
        z.object({
          id: z.number().int(),
          transport_mode: catalogSummarySchema,
          distance_km: z.number().nullable(),
          estimated_time_minutes: z.number().int().nullable(),
          estimated_cost_cop: z.number().nullable(),
          availability: z.string().nullable(),
        }),
      ),
    }),
  ),
});

export function pageSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    total: z.number().int(),
    limit: z.number().int(),
    offset: z.number().int(),
  });
}

export type CatalogSummaryDto = z.infer<typeof catalogSummarySchema>;
export type CatalogItemDto = z.infer<typeof catalogItemSchema>;
export type NodeDto = z.infer<typeof nodeSchema>;
export type MunicipalityDto = z.infer<typeof municipalitySchema>;
export type NodePhotoDto = z.infer<typeof nodePhotoSchema>;
export type TouristDestinationDto = z.infer<typeof touristDestinationSchema>;
export type ConnectionDto = z.infer<typeof connectionSchema>;
export interface PageDto<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
