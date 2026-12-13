import type { NodeDto } from '../../territorial-map/api/schemas.ts';
import { municipalityName } from '../../destinations/api/destinationView.ts';
import type {
  ConnectionDetailDto,
  ConnectionUpdate,
  Direction,
  DirectionDto,
  Directionality,
  TransportOptionDto,
  TransportOptionInput,
} from './connectionsService.ts';

/**
 * Reglas de presentación y de validación previa de las conexiones. Repiten las
 * restricciones del backend (app/schemas/connection.py y ConnectionService) para avisar
 * antes de enviar; el backend sigue siendo quien decide. Nunca se rellenan valores: un
 * campo vacío viaja como null («sin dato»), y 0 es un valor registrado.
 */

/** Límites del contrato: NUMERIC(10,2), NUMERIC(14,2), INTEGER y longitudes de texto. */
export const LIMITS = {
  distanceKm: 99_999_999.99,
  costCop: 999_999_999_999.99,
  timeMinutes: 2_147_483_647,
  availability: 100,
  text: 10_000,
} as const;

export const SIN_DATO = 'Sin dato';

/** Tipo y municipio, para distinguir nodos con nombres parecidos. */
export function nodeHint(node: NodeDto): string {
  return `${node.node_type.name} · ${municipalityName(node) ?? 'Sin municipio registrado'}`;
}

/** Sentidos que admite la direccionalidad: una conexión dirigida solo tiene FORWARD. */
export function allowedDirections(directionality: Directionality): Direction[] {
  return directionality === 'UNDIRECTED' ? ['FORWARD', 'REVERSE'] : ['FORWARD'];
}

/** Nodo de salida y de llegada del sentido: REVERSE recorre destino → origen. */
export function directionEnds(c: Pick<ConnectionDetailDto, 'origin_node' | 'destination_node'>, direction: Direction) {
  return direction === 'FORWARD' ? { from: c.origin_node, to: c.destination_node } : { from: c.destination_node, to: c.origin_node };
}

export function findDirection(c: Pick<ConnectionDetailDto, 'directions'>, direction: Direction): DirectionDto | undefined {
  return c.directions.find((d) => d.direction === direction);
}

/** Una conexión no dirigida puede no tener aún el sentido REVERSE. */
export const canAddReverse = (c: ConnectionDetailDto): boolean => c.directionality === 'UNDIRECTED' && !findDirection(c, 'REVERSE');

export const connectionLabel = (c: Pick<ConnectionDetailDto, 'origin_node' | 'destination_node' | 'directionality'>): string =>
  `${c.origin_node.name} ${c.directionality === 'UNDIRECTED' ? '↔' : '→'} ${c.destination_node.name}`;

/* ------------------------------------------------------------------ */
/* Alternativas de transporte                                           */
/* ------------------------------------------------------------------ */

/** Borrador de formulario: el medio como texto del select y los números como null si están vacíos. */
export interface OptionDraft {
  transportModeId: string;
  distanceKm: number | null;
  estimatedTimeMinutes: number | null;
  estimatedCostCop: number | null;
  availability: string;
  conditions: string;
  description: string;
}

export const emptyOptionDraft = (): OptionDraft => ({
  transportModeId: '',
  distanceKm: null,
  estimatedTimeMinutes: null,
  estimatedCostCop: null,
  availability: '',
  conditions: '',
  description: '',
});

export function draftFromOption(o: TransportOptionDto): OptionDraft {
  return {
    transportModeId: String(o.transport_mode.id),
    distanceKm: o.distance_km,
    estimatedTimeMinutes: o.estimated_time_minutes,
    estimatedCostCop: o.estimated_cost_cop,
    availability: o.availability ?? '',
    conditions: o.conditions ?? '',
    description: o.description ?? '',
  };
}

const optionalText = (value: string): string | null => value.trim() || null;

export function optionInput(d: OptionDraft): TransportOptionInput {
  return {
    transportModeId: Number(d.transportModeId),
    distanceKm: d.distanceKm,
    estimatedTimeMinutes: d.estimatedTimeMinutes,
    estimatedCostCop: d.estimatedCostCop,
    availability: optionalText(d.availability),
    conditions: optionalText(d.conditions),
    description: optionalText(d.description),
  };
}

/** Como mucho dos decimales (NUMERIC(_, 2)), tolerando el error de coma flotante. */
export function hasAtMostTwoDecimals(value: number): boolean {
  const cents = value * 100;
  return Math.abs(cents - Math.round(cents)) < 1e-6;
}

function decimalError(value: number | null, max: number): string | undefined {
  if (value === null) return undefined;
  if (!Number.isFinite(value) || value < 0) return 'Debe ser un número mayor o igual a 0.';
  if (!hasAtMostTwoDecimals(value)) return 'Usa como máximo dos decimales.';
  if (value > max) return 'El valor supera el máximo permitido.';
  return undefined;
}

/** Errores por campo de una alternativa: modo, distancia, tiempo, costo y textos. */
export function validateOption(d: OptionDraft): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.transportModeId) e.modo = 'Selecciona el medio de transporte.';
  const distance = decimalError(d.distanceKm, LIMITS.distanceKm);
  if (distance) e.distancia = distance;
  const cost = decimalError(d.estimatedCostCop, LIMITS.costCop);
  if (cost) e.costo = cost;
  const t = d.estimatedTimeMinutes;
  if (t !== null && (!Number.isInteger(t) || t < 0 || t > LIMITS.timeMinutes)) e.tiempo = 'Debe ser un número entero de minutos, mayor o igual a 0.';
  if (d.availability.trim().length > LIMITS.availability) e.disponibilidad = `Máximo ${LIMITS.availability} caracteres.`;
  if (d.conditions.trim().length > LIMITS.text) e.condiciones = `Máximo ${LIMITS.text} caracteres.`;
  if (d.description.trim().length > LIMITS.text) e.descripcion = `Máximo ${LIMITS.text} caracteres.`;
  return e;
}

/** Índices de las alternativas que repiten un medio ya elegido en el mismo sentido. */
export function repeatedModes(drafts: readonly Pick<OptionDraft, 'transportModeId'>[]): number[] {
  const seen = new Set<string>();
  const repeated: number[] = [];
  drafts.forEach((d, i) => {
    if (!d.transportModeId) return;
    if (seen.has(d.transportModeId)) repeated.push(i);
    seen.add(d.transportModeId);
  });
  return repeated;
}

/* ------------------------------------------------------------------ */
/* Conexión                                                             */
/* ------------------------------------------------------------------ */

export interface EndsDraft {
  originNodeId: string;
  destinationNodeId: string;
  directionality: Directionality | '';
}

export const SAME_NODE = 'Una conexión no puede unir un nodo consigo mismo.';
export const REVERSE_BLOCKS_DIRECTED =
  'La conexión tiene el sentido de regreso y una conexión dirigida solo admite la ida. Elimina primero el sentido de regreso.';

/** Errores de los datos propios de la conexión: nodos y direccionalidad. */
export function validateEnds(d: EndsDraft): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.originNodeId) e.origen = 'Selecciona el nodo de origen.';
  if (!d.destinationNodeId) e.destino = 'Selecciona el nodo de destino.';
  else if (d.destinationNodeId === d.originNodeId) e.destino = SAME_NODE;
  if (!d.directionality) e.direccionalidad = 'Elige si la conexión es dirigida o no dirigida.';
  return e;
}

/**
 * Cambios para el PATCH: solo los campos que difieren. Pasar a DIRECTED con REVERSE se
 * avisa antes de enviar, como hace el backend (409); los sentidos no se tocan nunca aquí.
 */
export function updateChanges(c: ConnectionDetailDto, d: EndsDraft): { changes: ConnectionUpdate; errors: Record<string, string> } {
  const errors = validateEnds(d);
  const changes: ConnectionUpdate = {};
  if (Object.keys(errors).length) return { changes, errors };
  const origin = Number(d.originNodeId);
  const destination = Number(d.destinationNodeId);
  if (origin !== c.origin_node.id) changes.originNodeId = origin;
  if (destination !== c.destination_node.id) changes.destinationNodeId = destination;
  if (d.directionality && d.directionality !== c.directionality) changes.directionality = d.directionality;
  if (changes.directionality === 'DIRECTED' && findDirection(c, 'REVERSE')) errors.direccionalidad = REVERSE_BLOCKS_DIRECTED;
  return { changes, errors };
}
