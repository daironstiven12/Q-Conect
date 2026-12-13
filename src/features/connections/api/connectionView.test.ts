import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionDetailDto } from './connectionsService.ts';
import {
  REVERSE_BLOCKS_DIRECTED,
  SAME_NODE,
  allowedDirections,
  canAddReverse,
  directionEnds,
  draftFromOption,
  emptyOptionDraft,
  hasAtMostTwoDecimals,
  nodeHint,
  optionInput,
  repeatedModes,
  updateChanges,
  validateEnds,
  validateOption,
} from './connectionView.ts';

const node = (id: number, name: string, type = 'tourist_attraction', municipality: { id: number; name: string; divipola_code: string } | null = { id: 1, name: 'Quibdó', divipola_code: '27001' }) => ({
  id,
  name,
  node_type: { id: 2, code: type, name: type === 'municipality' ? 'Municipio' : 'Atractivo turístico' },
  municipality,
  location_reference: null,
  latitude: null,
  longitude: null,
  altitude: null,
  gps_precision: null,
});

const CONN: ConnectionDetailDto = {
  id: 7,
  origin_node: node(1, 'Quibdó', 'municipality', null),
  destination_node: node(5, 'Tutunendo'),
  directionality: 'UNDIRECTED',
  verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
  directions: [{ id: 20, direction: 'FORWARD', transport_options: [] }],
};

test('una conexión dirigida solo admite la ida; una no dirigida admite ida y regreso', () => {
  assert.deepEqual(allowedDirections('DIRECTED'), ['FORWARD']);
  assert.deepEqual(allowedDirections('UNDIRECTED'), ['FORWARD', 'REVERSE']);
});

test('REVERSE recorre de destino a origen', () => {
  assert.equal(directionEnds(CONN, 'FORWARD').from.name, 'Quibdó');
  assert.equal(directionEnds(CONN, 'REVERSE').from.name, 'Tutunendo');
});

test('el regreso solo se ofrece en no dirigidas que aún no lo tienen', () => {
  assert.equal(canAddReverse(CONN), true);
  assert.equal(canAddReverse({ ...CONN, directionality: 'DIRECTED' }), false);
  assert.equal(canAddReverse({ ...CONN, directions: [...CONN.directions, { id: 21, direction: 'REVERSE', transport_options: [] }] }), false);
});

test('el nodo se distingue por tipo y municipio; un municipio es su propio municipio', () => {
  assert.equal(nodeHint(node(5, 'Tutunendo')), 'Atractivo turístico · Quibdó');
  assert.equal(nodeHint(node(1, 'Quibdó', 'municipality', null)), 'Municipio · Quibdó');
  assert.equal(nodeHint(node(9, 'Sin dato', 'tourist_attraction', null)), 'Atractivo turístico · Sin municipio registrado');
});

test('los campos vacíos viajan como null y el cero se conserva', () => {
  const input = optionInput({ ...emptyOptionDraft(), transportModeId: '3', distanceKm: 0, availability: '   ', description: ' Lancha ' });
  assert.deepEqual(input, { transportModeId: 3, distanceKm: 0, estimatedTimeMinutes: null, estimatedCostCop: null, availability: null, conditions: null, description: 'Lancha' });
});

test('un borrador desde el backend no convierte null en cero', () => {
  const d = draftFromOption({ id: 1, transport_mode: { id: 3, code: 'river', name: 'Fluvial' }, distance_km: null, estimated_time_minutes: 0, estimated_cost_cop: null, availability: null, conditions: null, description: null });
  assert.equal(d.distanceKm, null);
  assert.equal(d.estimatedTimeMinutes, 0);
  assert.equal(d.availability, '');
});

test('la alternativa respeta las restricciones del contrato', () => {
  assert.deepEqual(validateOption(emptyOptionDraft()), { modo: 'Selecciona el medio de transporte.' });
  const ok = { ...emptyOptionDraft(), transportModeId: '1' };
  assert.deepEqual(validateOption({ ...ok, distanceKm: 12.5, estimatedTimeMinutes: 0, estimatedCostCop: 0 }), {});
  const bad = validateOption({ ...ok, distanceKm: -1, estimatedTimeMinutes: 2.5, estimatedCostCop: 10.123, availability: 'x'.repeat(101) });
  assert.deepEqual(Object.keys(bad).sort(), ['costo', 'disponibilidad', 'distancia', 'tiempo']);
  assert.ok(validateOption({ ...ok, distanceKm: 100_000_000 }).distancia);
  assert.ok(validateOption({ ...ok, estimatedTimeMinutes: 2_147_483_648 }).tiempo);
});

test('dos decimales con tolerancia de coma flotante', () => {
  assert.equal(hasAtMostTwoDecimals(0.1 + 0.2), true);
  assert.equal(hasAtMostTwoDecimals(0.301), false);
  assert.equal(hasAtMostTwoDecimals(1.15), true);
  assert.equal(hasAtMostTwoDecimals(1.155), false);
});

test('un mismo medio no se repite dentro de un sentido', () => {
  assert.deepEqual(repeatedModes([{ transportModeId: '1' }, { transportModeId: '' }, { transportModeId: '1' }, { transportModeId: '2' }]), [2]);
});

test('los extremos son obligatorios y distintos, y la direccionalidad no se supone', () => {
  assert.deepEqual(Object.keys(validateEnds({ originNodeId: '', destinationNodeId: '', directionality: '' })).sort(), ['destino', 'direccionalidad', 'origen']);
  assert.equal(validateEnds({ originNodeId: '4', destinationNodeId: '4', directionality: 'DIRECTED' }).destino, SAME_NODE);
});

test('editar envía solo lo cambiado y avisa antes de pasar a dirigida con regreso', () => {
  const same = updateChanges(CONN, { originNodeId: '1', destinationNodeId: '5', directionality: 'UNDIRECTED' });
  assert.deepEqual(same, { changes: {}, errors: {} });
  const moved = updateChanges(CONN, { originNodeId: '1', destinationNodeId: '6', directionality: 'DIRECTED' });
  assert.deepEqual(moved.changes, { destinationNodeId: 6, directionality: 'DIRECTED' });
  assert.deepEqual(moved.errors, {});
  const withReverse = { ...CONN, directions: [...CONN.directions, { id: 21, direction: 'REVERSE' as const, transport_options: [] }] };
  assert.equal(updateChanges(withReverse, { originNodeId: '1', destinationNodeId: '5', directionality: 'DIRECTED' }).errors.direccionalidad, REVERSE_BLOCKS_DIRECTED);
});
