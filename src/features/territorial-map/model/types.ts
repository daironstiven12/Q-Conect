/** Modelo del mapa, independiente de la forma exacta de las respuestas del backend. */

export type PlaceKind = 'municipality' | 'place';

export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/** Estado de la ubicación: el mapa solo dibuja `valid`; los demás siguen en la lista. */
export type LocationStatus = 'valid' | 'missing' | 'invalid';

export interface CatalogLabel {
  readonly code: string;
  readonly name: string;
}

export interface MapPhoto {
  readonly id: number;
  readonly url: string;
  readonly description: string | null;
  readonly isPrimary: boolean;
}

/** Perfil turístico asociado a un nodo. */
export interface DestinationProfile {
  readonly id: number;
  readonly category: CatalogLabel;
  readonly verification: CatalogLabel;
  readonly description: string | null;
  readonly observations: string | null;
}

export interface MapPlace {
  /** Identificador del nodo en el backend; es la identidad del lugar en el mapa. */
  readonly nodeId: number;
  readonly name: string;
  readonly kind: PlaceKind;
  readonly nodeType: CatalogLabel;
  /** Municipio administrativo; en el nodo de un municipio es el propio municipio. */
  readonly municipalityId: number | null;
  readonly municipalityName: string | null;
  readonly locationReference: string | null;
  readonly coordinates: Coordinates | null;
  readonly locationStatus: LocationStatus;
  readonly destination: DestinationProfile | null;
  /** Fotografías conocidas sin consultas adicionales (las del perfil turístico). */
  readonly photos: readonly MapPhoto[];
}

/** Alternativa de transporte de un sentido. null significa "sin dato registrado". */
export interface TransportLeg {
  readonly mode: CatalogLabel;
  readonly distanceKm: number | null;
  readonly timeMinutes: number | null;
  readonly costCop: number | null;
  readonly availability: string | null;
}

/** Sentido registrado de una conexión, ya orientado de un nodo a otro. */
export interface ConnectionSense {
  readonly direction: string;
  readonly fromNodeId: number;
  readonly toNodeId: number;
  readonly options: readonly TransportLeg[];
}

/** Conexión registrada. Solo se conocen sus extremos, no el trazado del recorrido. */
export interface MapConnection {
  readonly id: number;
  readonly originNodeId: number;
  readonly destinationNodeId: number;
  readonly originName: string;
  readonly destinationName: string;
  readonly directionality: string;
  readonly transportModes: readonly string[];
  /** Solo los sentidos que el backend registra; el regreso nunca se supone. */
  readonly senses: readonly ConnectionSense[];
  readonly verification: CatalogLabel;
}

export interface ReferenceMunicipality {
  readonly id: number;
  readonly nodeId: number;
  readonly name: string;
  readonly divipolaCode: string;
}
