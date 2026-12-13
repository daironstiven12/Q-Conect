import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHttpClient } from '../../../services/api/httpClient.ts';
import { node, quibdo } from '../test/fixtures.ts';
import { PAGE_LIMIT, createTerritorialMapService } from './territorialMapService.ts';

function fakeBackend(handler: (url: URL) => unknown) {
  const calls: URL[] = [];
  const fetchImpl: typeof fetch = async (input) => {
    const url = new URL(String(input));
    calls.push(url);
    return new Response(JSON.stringify(handler(url)), { status: 200 });
  };
  const http = createHttpClient({ baseUrl: 'http://api.test', timeoutMs: 1000, fetchImpl });
  return { service: createTerritorialMapService(http), calls };
}

test('recorre todas las páginas de un listado', async () => {
  const nodes = Array.from({ length: PAGE_LIMIT + 3 }, (_, index) =>
    node({ id: index + 2, name: `Lugar ${index}` }),
  );
  const { service, calls } = fakeBackend((url) => {
    const offset = Number(url.searchParams.get('offset'));
    return {
      items: nodes.slice(offset, offset + PAGE_LIMIT),
      total: nodes.length,
      limit: PAGE_LIMIT,
      offset,
    };
  });
  const result = await service.listNodes(1);
  assert.equal(result.length, PAGE_LIMIT + 3);
  assert.equal(calls.length, 2);
  assert.equal(calls[0]?.pathname, '/api/v1/nodes');
  assert.equal(calls[0]?.searchParams.get('municipality_id'), '1');
});

test('sin municipio consulta todo el sistema; con municipio lo filtra', async () => {
  const { service, calls } = fakeBackend((url) =>
    url.pathname === '/api/v1/municipalities'
      ? { items: [quibdo], total: 1, limit: PAGE_LIMIT, offset: 0 }
      : { items: [], total: 0, limit: PAGE_LIMIT, offset: 0 },
  );
  assert.deepEqual(
    (await service.listMunicipalities()).map((item) => item.divipola_code),
    ['27001'],
  );
  assert.deepEqual(await service.listTouristDestinations(), []);
  assert.deepEqual(await service.listConnections(1), []);
  assert.deepEqual(
    calls.map(
      (url) => `${url.pathname}?municipality_id=${url.searchParams.get('municipality_id')}`,
    ),
    [
      '/api/v1/municipalities?municipality_id=null',
      '/api/v1/tourist-destinations?municipality_id=null',
      '/api/v1/connections?municipality_id=1',
    ],
  );
});

test('las rutas relativas de fotografías se resuelven contra la URL base', () => {
  const { service } = fakeBackend(() => ({}));
  assert.equal(
    service.resolveUrl('/api/v1/nodes/5/photos/2/content'),
    'http://api.test/api/v1/nodes/5/photos/2/content',
  );
});
