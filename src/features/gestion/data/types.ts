/**
 * Domain types for the connectivity management module. They mirror the backend
 * models (app/models/*.py and database/Q_Conecta_schema_inicial.sql) in camelCase,
 * so the demo store can later be swapped for the real API services.
 */

/** node_types.code */
export type TipoNodo = 'municipality' | 'tourist_attraction' | 'community' | 'reference_point';
/** destination_categories.code */
export type Categoria = 'natural' | 'cultural' | 'historical' | 'recreational';
/** verification_statuses.code */
export type EstadoVerificacion = 'pending' | 'in_review' | 'verified' | 'needs_update';
/** connections.directionality */
export type Direccionalidad = 'DIRECTED' | 'UNDIRECTED';
/** connection_directions.direction */
export type Sentido = 'FORWARD' | 'REVERSE';

export interface Departamento {
  id: string;
  codigo: string | null;
  nombre: string;
}

/** nodes — a place of the graph. Municipality nodes have municipioId = null. */
export interface Nodo {
  id: string;
  nombre: string;
  tipo: TipoNodo;
  municipioId: string | null;
  referenciaUbicacion: string | null;
  /** latitude/longitude are both set or both null (coordinates_pair). */
  latitud: number | null;
  longitud: number | null;
  altitud: number | null;
  precisionGps: number | null;
  archivadoEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

/** municipalities — administrative record, represented by its node (name lives there). */
export interface Municipio {
  id: string;
  nodoId: string;
  departamentoId: string;
  codigoDivipola: string;
  creadoEn: string;
  actualizadoEn: string;
}

/** node_photos — one primary photo per node at most. */
export interface FotoNodo {
  id: string;
  nodoId: string;
  ruta: string;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  descripcion: string | null;
  principal: boolean;
  creadoEn: string;
}

/** tourist_destinations — tourism profile of exactly one node. */
export interface Destino {
  id: string;
  nodoId: string;
  categoria: Categoria;
  descripcion: string | null;
  observaciones: string | null;
  estadoVerificacion: EstadoVerificacion;
  archivadoEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

/** transport_modes */
export interface MedioTransporte {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

/** connection_transport_options — distance/time/cost belong here, per direction. */
export interface OpcionTransporte {
  id: string;
  medioId: string;
  distanciaKm: number | null;
  tiempoMin: number | null;
  costoCop: number | null;
  disponibilidad: string | null;
  condiciones: string | null;
  descripcion: string | null;
}

/** connection_directions */
export interface SentidoConexion {
  sentido: Sentido;
  opciones: OpcionTransporte[];
}

/** connections — parallel connections between the same nodes are allowed. */
export interface Conexion {
  id: string;
  origenId: string;
  destinoId: string;
  direccionalidad: Direccionalidad;
  sentidos: SentidoConexion[];
  estadoVerificacion: EstadoVerificacion;
  archivadoEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

/**
 * connection_verifications / destination_verifications. A connection verification
 * belongs to the whole connection (not to a direction or a transport option).
 */
export interface Verificacion {
  id: string;
  entidad: 'conexion' | 'destino';
  registroId: string;
  estado: EstadoVerificacion;
  verificadoPor: string | null;
  notas: string | null;
  verificadoEn: string;
}

/** Session-only log shown in the dashboard (not a backend table). */
export interface Actividad {
  id: string;
  accion: 'crear' | 'editar' | 'eliminar' | 'archivar' | 'activar' | 'verificar' | 'cargar';
  entidad: 'municipio' | 'nodo' | 'destino' | 'conexion' | 'medio' | 'foto' | 'verificacion' | 'datos';
  descripcion: string;
  fecha: string;
}
