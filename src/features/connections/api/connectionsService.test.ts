import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHttpClient, HttpError } from '../../../services/api/httpClient.ts';
import { createMemoryStorage, createSessionStore } from '../../../services/api/sessionStore.ts';
import { createConnectionsService, type TransportOptionInput } from './connectionsService.ts';
import { toUiError } from '../../destinations/api/destinationErrors.ts';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const empty = (status: number) => new Response(null, { status });

const node = (id: number, name: string) => ({
  id,
  name,
  node_type: { id: 2, code: 'tourist_attraction', name: 'Atractivo turístico' },
  municipality: { id: 1, name: 'Quibdó', divipola_code: '27001' },
  location_reference: null,
  latitude: null,
  longitude: null,
  altitude: null,
  gps_precision: null,
});
const RIVER = { id: 3, code: 'river', name: 'Fluvial' };
const OPTION = { id: 11, transport_mode: RIVER, distance_km: 0, estimated_time_minutes: null, estimated_cost_cop: 25000.5, availability: null, conditions: null, description: 'Lancha' };
const CONN = {
  id: 7,
  origin_node: node(1, 'Quibdó'),
  destination_node: node(5, 'Tutunendo'),
  directionality: 'UNDIRECTED',
  verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
  directions: [
    { id: 20, direction: 'FORWARD', transport_options: [OPTION] },
    { id: 21, direction: 'REVERSE', transport_options: [] },
  ],
};
const INPUT: TransportOptionInput = { transportModeId: 3, distanceKm: 0, estimatedTimeMinutes: null, estimatedCostCop: 25000.5, availability: null, conditions: null, description: 'Lancha' };
const BODY = { transport_mode_id: 3, distance_km: 0, estimated_time_minutes: null, estimated_cost_cop: 25000.5, availability: null, conditions: null, description: 'Lancha' };

interface Call {
  key: string;
  body: unknown;
  auth: string | null;
}

function setup(routes: Record<string, (body: unknown) => Response>, token: string | null = 'jwt-gestor') {
  const calls: Call[] = [];
  const session = createSessionStore(createMemoryStorage());
  if (token) session.save(token, 1800);
  const http = createHttpClient({
    baseUrl: '',
    timeoutMs: 1000,
    getAccessToken: () => session.token(),
    onUnauthorized: (t) => session.expire(t),
    fetchImpl: async (input, init) => {
      const key = `${init?.method ?? 'GET'} ${String(input)}`;
      const raw = init?.body;
      calls.push({ key, body: typeof raw === 'string' ? JSON.parse(raw) : undefined, auth: new Headers(init?.headers).get('Authorization') });
      const route = routes[key];
      return route ? route(raw) : json(404, { detail: 'No encontrado' });
    },
  });
  return { service: createConnectionsService(http), calls };
}

async function rejectsWith(promise: Promise<unknown>, status: number): Promise<HttpError> {
  let captured: HttpError | null = null;
  await assert.rejects(promise, (e: unknown) => {
    captured = e as HttpError;
    return e instanceof HttpError && e.status === status;
  });
  return captured as unknown as HttpError;
}

test('el listado envía solo los filtros reales con valor y la paginación', async () => {
  const { service, calls } = setup({
    'GET /api/v1/connections?node_id=5&municipality_id=1&directionality=DIRECTED&transport_mode_id=3&verification_status_id=2&limit=10&offset=20': () =>
      json(200, { items: [CONN], total: 21, limit: 10, offset: 20 }),
    'GET /api/v1/connections?origin_node_id=1&destination_node_id=5&limit=1&offset=0': () => json(200, { items: [], total: 0, limit: 1, offset: 0 }),
  });
  const page = await service.list({ nodeId: 5, municipalityId: 1, directionality: 'DIRECTED', transportModeId: 3, verificationStatusId: 2, limit: 10, offset: 20 });
  assert.equal(page.total, 21);
  const pair = await service.list({ originNodeId: 1, destinationNodeId: 5, limit: 1, offset: 0 });
  assert.equal(pair.total, 0);
  assert.equal(calls.length, 2);
});

test('el detalle conserva null y cero como valores distintos y respeta los sentidos', async () => {
  const { service } = setup({ 'GET /api/v1/connections/7': () => json(200, CONN) });
  const c = await service.get(7);
  const forward = c.directions[0]?.transport_options[0];
  assert.equal(forward?.distance_km, 0);
  assert.equal(forward?.estimated_time_minutes, null);
  assert.equal(forward?.availability, null);
  assert.deepEqual(c.directions.map((d) => d.direction), ['FORWARD', 'REVERSE']);
});

test('una respuesta con una direccionalidad desconocida no se acepta en silencio', async () => {
  const { service } = setup({ 'GET /api/v1/connections/7': () => json(200, { ...CONN, directionality: 'BOTH' }) });
  await assert.rejects(service.get(7), (e: unknown) => e instanceof HttpError && e.code === 'respuesta_invalida');
});

test('crear envía nodos, direccionalidad y sentidos en una sola petición, con null para lo desconocido', async () => {
  const { service, calls } = setup({ 'POST /api/v1/connections': () => json(201, CONN) });
  await service.create({
    originNodeId: 1,
    destinationNodeId: 5,
    directionality: 'UNDIRECTED',
    directions: [
      { direction: 'FORWARD', options: [INPUT] },
      { direction: 'REVERSE', options: [] },
    ],
  });
  assert.deepEqual(calls[0]?.body, {
    origin_node_id: 1,
    destination_node_id: 5,
    directionality: 'UNDIRECTED',
    directions: [
      { direction: 'FORWARD', transport_options: [BODY] },
      { direction: 'REVERSE', transport_options: [] },
    ],
  });
  assert.equal(calls[0]?.auth, 'Bearer jwt-gestor');
});

test('editar envía solo los campos cambiados y nunca los sentidos', async () => {
  const { service, calls } = setup({ 'PATCH /api/v1/connections/7': () => json(200, CONN) });
  await service.update(7, { directionality: 'DIRECTED' });
  assert.deepEqual(calls[0]?.body, { directionality: 'DIRECTED' });
});

test('sentidos y alternativas usan sus propios endpoints', async () => {
  const { service, calls } = setup({
    'POST /api/v1/connections/7/directions': () => json(201, CONN.directions[1]),
    'DELETE /api/v1/connections/7/directions/REVERSE': () => empty(204),
    'POST /api/v1/connections/7/directions/REVERSE/transport-options': () => json(201, OPTION),
    'PATCH /api/v1/connections/7/directions/FORWARD/transport-options/11': () => json(200, OPTION),
    'DELETE /api/v1/connections/7/directions/FORWARD/transport-options/11': () => empty(204),
    'DELETE /api/v1/connections/7': () => empty(204),
  });
  await service.addDirection(7, { direction: 'REVERSE', options: [] });
  await service.addOption(7, 'REVERSE', INPUT);
  await service.updateOption(7, 'FORWARD', 11, INPUT);
  await service.removeOption(7, 'FORWARD', 11);
  await service.removeDirection(7, 'REVERSE');
  await service.archive(7);
  assert.deepEqual(calls[0]?.body, { direction: 'REVERSE', transport_options: [] });
  assert.deepEqual(calls[1]?.body, BODY);
  assert.deepEqual(calls[2]?.body, BODY);
  assert.deepEqual(
    calls.map((c) => c.key.split(' ')[0]),
    ['POST', 'POST', 'PATCH', 'DELETE', 'DELETE', 'DELETE'],
  );
});

test('los errores de negocio conservan el mensaje del backend', async () => {
  const { service } = setup({
    'POST /api/v1/connections': () => json(400, { detail: 'Una conexión no puede unir un nodo consigo mismo.' }),
    'POST /api/v1/connections/7/directions/FORWARD/transport-options': () => json(409, { detail: 'El sentido ya tiene una alternativa con ese medio de transporte.' }),
    'PATCH /api/v1/connections/7': () => json(409, { detail: 'La conexión tiene el sentido REVERSE y una conexión dirigida solo admite FORWARD.' }),
    'DELETE /api/v1/connections/8': () => json(404, { detail: 'La conexión solicitada no existe.' }),
  });
  const same = await rejectsWith(service.create({ originNodeId: 1, destinationNodeId: 1, directionality: 'DIRECTED', directions: [{ direction: 'FORWARD', options: [] }] }), 400);
  assert.equal(toUiError(same).message, 'Una conexión no puede unir un nodo consigo mismo.');
  const dup = await rejectsWith(service.addOption(7, 'FORWARD', INPUT), 409);
  assert.match(toUiError(dup).message, /ya tiene una alternativa/);
  await rejectsWith(service.update(7, { directionality: 'DIRECTED' }), 409);
  const gone = await rejectsWith(service.archive(8), 404);
  assert.equal(toUiError(gone).message, 'La conexión solicitada no existe.');
});

test('sin permisos o con un token inválido el backend decide y el error se informa', async () => {
  const { service } = setup(
    {
      'POST /api/v1/connections': () => json(403, { detail: 'No tienes permiso para realizar esta acción.' }),
      'DELETE /api/v1/connections/7': () => json(401, { detail: 'Token inválido.' }),
    },
    'jwt-usuario',
  );
  const forbidden = await rejectsWith(service.create({ originNodeId: 1, destinationNodeId: 5, directionality: 'DIRECTED', directions: [{ direction: 'FORWARD', options: [] }] }), 403);
  assert.equal(toUiError(forbidden).message, 'No tienes permiso para realizar esta acción.');
  const expired = await rejectsWith(service.archive(7), 401);
  assert.equal(toUiError(expired).message, 'Tu sesión no es válida o caducó. Inicia sesión de nuevo.');
});

test('el catálogo de medios incluye si el medio está activo', async () => {
  const { service } = setup({
    'GET /api/v1/catalogs/transport-modes': () => json(200, [{ ...RIVER, description: null, is_active: false }]),
  });
  const [mode] = await service.transportModes();
  assert.equal(mode?.is_active, false);
});
