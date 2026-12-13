import assert from 'node:assert/strict';
import { test } from 'node:test';
import { destination, node, quibdo, resolveUrl } from '../test/fixtures.ts';
import { buildPlaces } from './adapters.ts';
import {
  EMPTY_FILTERS,
  filterPlaces,
  hasActiveFilters,
  normalizeText,
  sortPlaces,
} from './filters.ts';

const malecon = node({ id: 5, name: 'Malecón', latitude: 5.69, longitude: -76.66 });
const terminal = node({
  id: 6,
  name: 'Terminal',
  node_type: { id: 4, code: 'reference_point', name: 'Punto de referencia' },
});
const remote = node({
  id: 8,
  name: 'Capurganá',
  municipality: { id: 2, name: 'Acandí', divipola_code: '27006' },
});
const places = buildPlaces(
  [quibdo],
  [malecon, terminal, remote],
  [destination(malecon), destination(remote)],
  resolveUrl,
);
// Zona de prueba: Quibdó (nodo 1) y sus lugares.
const zone = new Set([1, 5, 6]);
const run = (filters: Partial<typeof EMPTY_FILTERS>) =>
  filterPlaces(places, { ...EMPTY_FILTERS, ...filters }, zone).map((p) => p.nodeId);

test('la búsqueda ignora tildes y mayúsculas y alcanza cualquier municipio', () => {
  assert.equal(normalizeText(' QUIBDÓ '), 'quibdo');
  assert.deepEqual(run({ query: 'malecon' }), [5]);
  assert.deepEqual(run({ query: 'capurgana' }), [8]);
  assert.deepEqual(run({ query: 'acandi' }), [8]);
  assert.deepEqual(run({ query: 'natural' }), [5, 8]);
});

test('por defecto muestra solo destinos de la zona de exploración', () => {
  assert.deepEqual(run({}), [5]);
  assert.deepEqual(run({ scope: 'all' }), [5, 8]);
  assert.deepEqual(run({ municipalityId: 2 }), [8]);
});

test('filtra por tipo, categoría, verificación y ubicación', () => {
  assert.deepEqual(run({ kind: 'municipality' }), [1]);
  assert.deepEqual(run({ kind: 'other' }), [6]);
  assert.deepEqual(run({ kind: null }), [1, 5, 6]);
  assert.deepEqual(run({ categoryCode: 'natural', scope: 'all' }), [5, 8]);
  assert.deepEqual(run({ verificationCode: 'pending' }), [5]);
  assert.deepEqual(run({ onlyWithLocation: true, kind: null }), [5]);
  assert.equal(hasActiveFilters(EMPTY_FILTERS), false);
  assert.equal(hasActiveFilters({ ...EMPTY_FILTERS, onlyWithLocation: true }), true);
  assert.equal(hasActiveFilters({ ...EMPTY_FILTERS, scope: 'all' }), true);
});

test('ordena por nombre sin alterar la lista original', () => {
  assert.deepEqual(
    sortPlaces(places, 'name-asc').map((p) => p.name),
    ['Capurganá', 'Malecón', 'Quibdó', 'Terminal'],
  );
  assert.deepEqual(
    sortPlaces(places, 'name-desc').map((p) => p.name),
    ['Terminal', 'Quibdó', 'Malecón', 'Capurganá'],
  );
  assert.deepEqual(
    places.map((p) => p.nodeId),
    [1, 5, 6, 8],
  );
});
