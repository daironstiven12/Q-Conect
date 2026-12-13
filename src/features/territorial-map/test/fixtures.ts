import type { MunicipalityDto, NodeDto, TouristDestinationDto } from '../api/schemas.ts';

/**
 * Datos de prueba con la forma real de las respuestas del backend. Las coordenadas son
 * valores de prueba para los adaptadores; no se usan en la aplicación.
 */
export const quibdo: MunicipalityDto = {
  id: 1,
  node_id: 1,
  name: 'Quibdó',
  divipola_code: '27001',
  department: { id: 1, code: '27', name: 'Chocó' },
  location_reference: null,
  latitude: null,
  longitude: null,
  altitude: null,
  gps_precision: null,
};

export function node(overrides: Partial<NodeDto> & Pick<NodeDto, 'id' | 'name'>): NodeDto {
  return {
    node_type: { id: 2, code: 'tourist_attraction', name: 'Atractivo turístico' },
    municipality: { id: 1, name: 'Quibdó', divipola_code: '27001' },
    location_reference: null,
    latitude: null,
    longitude: null,
    altitude: null,
    gps_precision: null,
    ...overrides,
  };
}

export function destination(
  nodeDto: NodeDto,
  overrides: Partial<TouristDestinationDto> = {},
): TouristDestinationDto {
  return {
    id: nodeDto.id * 10,
    node: nodeDto,
    category: { id: 1, code: 'natural', name: 'Natural' },
    description: 'Descripción de prueba.',
    additional_observations: null,
    verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
    photos: [],
    ...overrides,
  };
}

export const resolveUrl = (path: string) => `http://api.test${path}`;
