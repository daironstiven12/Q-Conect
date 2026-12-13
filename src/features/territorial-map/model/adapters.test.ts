import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { destination, node, quibdo, resolveUrl } from '../test/fixtures.ts';
import {
  buildPlaces,
  summarizePlaces,
  toCoordinates,
  toMapConnection,
  toMapPhotos,
} from './adapters.ts';
import { toFeatureCollection } from './geojson.ts';

describe('toCoordinates', () => {
  test('acepta un par válido', () => {
    assert.deepEqual(toCoordinates(5.69, -76.66), {
      coordinates: { latitude: 5.69, longitude: -76.66 },
      status: 'valid',
    });
  });
  test('sin uno de los valores el lugar queda sin coordenadas', () => {
    assert.equal(toCoordinates(null, -76.66).status, 'missing');
    assert.equal(toCoordinates(5.69, null).status, 'missing');
  });
  test('rechaza valores fuera de rango o no finitos', () => {
    assert.equal(toCoordinates(95, -76.66).status, 'invalid');
    assert.equal(toCoordinates(5.69, Number.NaN).status, 'invalid');
  });
});

describe('buildPlaces', () => {
  test('incluye el municipio aunque no tenga coordenadas ni perfil turístico', () => {
    const places = buildPlaces([quibdo], [], [], resolveUrl);
    assert.equal(places.length, 1);
    assert.equal(places[0]?.kind, 'municipality');
    assert.equal(places[0]?.locationStatus, 'missing');
    assert.equal(places[0]?.destination, null);
  });

  test('un nodo con perfil turístico es destino; uno sin perfil se conserva', () => {
    const malecon = node({ id: 5, name: 'Malecón', latitude: 5.69, longitude: -76.66 });
    const terminal = node({
      id: 6,
      name: 'Terminal',
      node_type: { id: 4, code: 'reference_point', name: 'Punto de referencia' },
    });
    const places = buildPlaces([quibdo], [malecon, terminal], [destination(malecon)], resolveUrl);
    const byId = new Map(places.map((place) => [place.nodeId, place]));
    assert.equal(byId.get(5)?.destination?.category.name, 'Natural');
    assert.equal(byId.get(6)?.destination, null);
    assert.equal(byId.get(6)?.nodeType.name, 'Punto de referencia');
  });

  test('el municipio con perfil turístico conserva su identidad territorial', () => {
    const municipalityNode = node({
      id: 1,
      name: 'Quibdó',
      node_type: { id: 1, code: 'municipality', name: 'Municipio' },
      municipality: null,
    });
    const places = buildPlaces([quibdo], [], [destination(municipalityNode)], resolveUrl);
    assert.equal(places.length, 1);
    assert.equal(places[0]?.kind, 'municipality');
    assert.ok(places[0]?.destination);
  });

  test('un destino ausente del listado de nodos no se pierde ni se duplica', () => {
    const remote = node({ id: 9, name: 'Cascada' });
    const places = buildPlaces([quibdo], [remote], [destination(remote)], resolveUrl);
    assert.equal(places.filter((place) => place.nodeId === 9).length, 1);
    assert.equal(buildPlaces([quibdo], [], [destination(remote)], resolveUrl).length, 2);
  });

  test('las fotografías usan la URL resuelta y la principal va primero', () => {
    const malecon = node({ id: 5, name: 'Malecón' });
    const photo = (id: number, isPrimary: boolean) => ({
      id,
      node_id: 5,
      url: `/api/v1/nodes/5/photos/${id}/content`,
      mime_type: 'image/webp',
      file_size_bytes: 100,
      description: null,
      is_primary: isPrimary,
      created_at: '2026-12-01T00:00:00Z',
    });
    const places = buildPlaces(
      [quibdo],
      [],
      [destination(malecon, { photos: [photo(1, false), photo(2, true)] })],
      resolveUrl,
    );
    const photos = places.find((place) => place.nodeId === 5)?.photos ?? [];
    assert.deepEqual(
      photos.map((item) => item.id),
      [2, 1],
    );
    assert.equal(photos[0]?.url, 'http://api.test/api/v1/nodes/5/photos/2/content');
    assert.deepEqual(toMapPhotos([], resolveUrl), []);
  });
});

describe('GeoJSON y resumen', () => {
  test('solo dibuja lugares válidos, en orden [longitud, latitud]', () => {
    const malecon = node({ id: 5, name: 'Malecón', latitude: 5.69, longitude: -76.66 });
    const broken = node({ id: 7, name: 'Dato dudoso', latitude: 200, longitude: -76.6 });
    const places = buildPlaces([quibdo], [malecon, broken], [destination(malecon)], resolveUrl);
    const collection = toFeatureCollection(places);
    assert.equal(collection.features.length, 1);
    assert.deepEqual(collection.features[0]?.geometry.coordinates, [-76.66, 5.69]);
    assert.equal(collection.features[0]?.properties.variant, 'destination');

    assert.deepEqual(summarizePlaces(places), {
      total: 3,
      withCoordinates: 1,
      withoutCoordinates: 1,
      invalidCoordinates: 1,
      touristDestinations: 1,
      photos: 0,
    });
  });
});

describe('toMapConnection', () => {
  const option = (id: number) => ({
    id,
    transport_mode: { id: 1, code: 'land', name: 'Terrestre' },
    distance_km: 16,
    estimated_time_minutes: id === 1 ? 45 : null,
    estimated_cost_cop: null,
    availability: 'Por horarios',
  });
  const origin = node({ id: 5, name: 'Quibdó' });
  const target = node({ id: 6, name: 'Tutunendo' });
  const base = {
    id: 3,
    origin_node: origin,
    destination_node: target,
    verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
  };

  test('orienta cada sentido y conserva los nulos, sin inventar trazado', () => {
    const connection = toMapConnection({
      ...base,
      directionality: 'UNDIRECTED',
      directions: [
        { id: 1, direction: 'FORWARD', transport_options: [option(1)] },
        { id: 2, direction: 'REVERSE', transport_options: [option(2)] },
      ],
    });
    assert.deepEqual(connection.transportModes, ['Terrestre']);
    assert.deepEqual(
      connection.senses.map((sense) => [sense.direction, sense.fromNodeId, sense.toNodeId]),
      [
        ['FORWARD', 5, 6],
        ['REVERSE', 6, 5],
      ],
    );
    assert.equal(connection.senses[1]?.options[0]?.timeMinutes, null);
    assert.equal('geometry' in connection, false);
  });

  test('una conexión dirigida no gana un sentido de regreso', () => {
    const connection = toMapConnection({
      ...base,
      directionality: 'DIRECTED',
      directions: [{ id: 1, direction: 'FORWARD', transport_options: [option(1)] }],
    });
    assert.equal(connection.senses.length, 1);
    assert.equal(connection.senses[0]?.toNodeId, 6);
  });
});
