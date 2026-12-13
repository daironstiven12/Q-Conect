import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { destination, node, quibdo, resolveUrl } from '../test/fixtures.ts';
import { buildPlaces, toMapConnection } from './adapters.ts';
import { distanceKm, explorationZone, legsFromReference } from './geography.ts';
import type { ConnectionDto, NodeDto } from '../api/schemas.ts';

// Coordenadas de prueba; los municipios de ejemplo no se dibujan en la aplicación.
const tado = { id: 2, name: 'Tadó', divipola_code: '27787' };
const acandi = { id: 3, name: 'Acandí', divipola_code: '27006' };
const malecon = node({ id: 10, name: 'Malecón', latitude: 5.69, longitude: -76.662 });
const airport = node({
  id: 11,
  name: 'Aeropuerto',
  latitude: 5.691,
  longitude: -76.644,
  node_type: { id: 4, code: 'reference_point', name: 'Punto de referencia' },
});
const nearby = node({ id: 12, name: 'Cerca', municipality: tado, latitude: 5.5, longitude: -76.6 });
const far = node({
  id: 13,
  name: 'Capurganá',
  municipality: acandi,
  latitude: 8.64,
  longitude: -77.35,
});
const noCoords = node({ id: 14, name: 'Sin coordenadas', municipality: tado });
const places = buildPlaces(
  [quibdo],
  [malecon, airport, nearby, far, noCoords],
  [malecon, nearby, far, noCoords].map((item) => destination(item)),
  resolveUrl,
);

function connection(
  id: number,
  origin: NodeDto,
  target: NodeDto,
  directions: string[],
  directionality = 'UNDIRECTED',
): ConnectionDto {
  return {
    id,
    origin_node: origin,
    destination_node: target,
    directionality,
    verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
    directions: directions.map((direction, index) => ({
      id: id * 10 + index,
      direction,
      transport_options: [
        {
          id: id * 10 + index,
          transport_mode: { id: 1, code: 'land', name: 'Terrestre' },
          distance_km: direction === 'FORWARD' ? 30 : null,
          estimated_time_minutes: null,
          estimated_cost_cop: null,
          availability: null,
        },
      ],
    })),
  };
}

describe('zona de exploración', () => {
  test('la distancia haversine es razonable', () => {
    assert.ok(
      Math.abs(distanceKm({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 }) - 111.2) <
        0.5,
    );
  });

  test('incluye Quibdó y los lugares cercanos; deja fuera los lejanos y los sin coordenadas', () => {
    const zone = explorationZone(places, quibdo.id, 40);
    assert.ok(zone.has(1));
    assert.ok(zone.has(10));
    assert.ok(zone.has(11));
    assert.ok(zone.has(12));
    assert.equal(zone.has(13), false);
    assert.equal(zone.has(14), false);
  });
});

describe('tramos desde Quibdó', () => {
  test('usa el sentido de ida o el de regreso solo si existe', () => {
    const connections = [
      connection(1, malecon, nearby, ['FORWARD', 'REVERSE']),
      connection(2, noCoords, malecon, ['FORWARD', 'REVERSE']),
      connection(3, far, airport, ['FORWARD'], 'DIRECTED'),
    ].map(toMapConnection);
    const toNearby = legsFromReference(connections, places, quibdo.id, 12);
    assert.deepEqual(
      toNearby.map((leg) => [leg.fromName, leg.direction]),
      [['Malecón', 'FORWARD']],
    );
    const toNoCoords = legsFromReference(connections, places, quibdo.id, 14);
    assert.deepEqual(
      toNoCoords.map((leg) => [leg.fromName, leg.direction]),
      [['Malecón', 'REVERSE']],
    );
    // La conexión dirigida va de Capurganá al aeropuerto: no sirve para ir desde Quibdó.
    assert.deepEqual(legsFromReference(connections, places, quibdo.id, 13), []);
  });
});
