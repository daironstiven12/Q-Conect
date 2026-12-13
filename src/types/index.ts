export type Direccionalidad = 'unidireccional' | 'bidireccional' | 'no_determinada';
export type Disponibilidad = 'disponible' | 'no_disponible' | 'condicionada' | 'no_determinada';

export interface Imagen { id: string; url: string; nombreArchivo: string; tipoMime: string; tamanoBytes: number; fechaCarga: string; }

export interface Destino {
  id: string; nombre: string; descripcion: string; categoriaId: string; municipioId: string;
  referenciaUbicacion: string; latitud: number | null; longitud: number | null; altitudM?: number | null; precisionGpsM?: number | null;
  observaciones?: string; activo: boolean; fechaCreacion: string; fechaActualizacion: string; imagenes: Imagen[];
}

export interface Conexion {
  id: string; origenId: string; destinoId: string; medioTransporteId: string;
  distanciaKm?: number | null; tiempoMinutos?: number | null; costoCop?: number | null;
  direccionalidad: Direccionalidad; disponibilidad: Disponibilidad; condicionesRecorrido?: string; descripcion?: string; observaciones?: string;
  activo: boolean; fechaCreacion: string; fechaActualizacion: string; imagenes: Imagen[]; estadoVerificacionId?: string;
}

export interface Catalogo { id: string; nombre: string; descripcion?: string; activo?: boolean; }
export type Categoria = Catalogo;
export type MedioTransporte = Catalogo;
export type EstadoVerificacion = Catalogo; // verificado en campo, con fuente oficial, ...
export type TipoFuente = Catalogo;
export interface Municipio extends Catalogo { departamentoId: string; }
export type Departamento = Catalogo;

export type RolUsuario = 'usuario' | 'gestor_conectividad' | 'superadministrador';
export interface Usuario { id: string; nombres: string; apellidos: string; correo: string; rol: RolUsuario; habilitado: boolean; fechaCreacion: string; fechaActualizacion: string; }

export interface Recoleccion {
  id: string; destinoId: string; conexionId?: string; responsable: string; fechaRecoleccion: string; estadoVerificacionId: string;
  fuentes: string[]; observaciones?: string;
}

export interface EventoAuditoria { id: string; usuarioId?: string; accion: string; entidad: string; registroId: string; detalle?: unknown; fechaEvento: string; }

export interface AppError { code: string; message: string; fieldErrors?: Record<string, string[]>; }
export class QConectaError extends Error implements AppError { constructor(public code: string, message: string, public fieldErrors?: Record<string, string[]>) { super(message); } }

export interface Paginacion<T> { items: T[]; page: number; pageSize: number; total: number; }
export interface Filtros { q?: string; page?: number; pageSize?: number; [k: string]: unknown; }
