import type { Categoria, Direccionalidad, EstadoVerificacion, Sentido, TipoNodo } from './types';

/** Names from the catalog seeds in database/Q_Conecta_schema_inicial.sql. */
export const TIPO_NODO_LABEL: Record<TipoNodo, string> = {
  municipality: 'Municipio',
  tourist_attraction: 'Atractivo turístico',
  community: 'Comunidad',
  reference_point: 'Punto de referencia',
};
export const TIPOS_NODO = Object.keys(TIPO_NODO_LABEL) as TipoNodo[];

export const CATEGORIA_LABEL: Record<Categoria, string> = {
  natural: 'Natural',
  cultural: 'Cultural',
  historical: 'Histórico',
  recreational: 'Recreativo',
};
export const CATEGORIAS = Object.keys(CATEGORIA_LABEL) as Categoria[];

export const ESTADO_LABEL: Record<EstadoVerificacion, string> = {
  pending: 'Pendiente',
  in_review: 'En revisión',
  verified: 'Verificado',
  needs_update: 'Requiere actualización',
};
export const ESTADO_DESC: Record<EstadoVerificacion, string> = {
  pending: 'Información registrada que todavía no ha sido verificada.',
  in_review: 'Información en proceso de validación.',
  verified: 'Información comprobada mediante fuentes o evidencias.',
  needs_update: 'Información que necesita revisión o actualización.',
};
export const ESTADOS = Object.keys(ESTADO_LABEL) as EstadoVerificacion[];

export const DIRECCIONALIDAD_LABEL: Record<Direccionalidad, string> = {
  DIRECTED: 'Dirigida',
  UNDIRECTED: 'No dirigida',
};
export const SENTIDO_LABEL: Record<Sentido, string> = {
  FORWARD: 'Ida (origen → destino)',
  REVERSE: 'Regreso (destino → origen)',
};
