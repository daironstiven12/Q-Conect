import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHttpClient, HttpError } from '../../../services/api/httpClient.ts';
import { createMemoryStorage, createSessionStore } from '../../../services/api/sessionStore.ts';
import { createDestinationsService } from './destinationsService.ts';
import { toUiError } from './destinationErrors.ts';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const empty = (status: number) => new Response(null, { status });

const NODE = {
  id: 5,
  name: 'Cascada de Tutunendo',
  node_type: { id: 2, code: 'tourist_attraction', name: 'Atractivo turístico' },
  municipality: { id: 1, name: 'Quibdó', divipola_code: '27001' },
  location_reference: null,
  latitude: null,
  longitude: null,
  altitude: null,
  gps_precision: null,
};
const PHOTO = { id: 9, node_id: 5, url: '/api/v1/nodes/5/photos/9/content', mime_type: 'image/webp', file_size_bytes: 2048, description: null, is_primary: true, created_at: '2026-12-01T10:00:00Z' };
const DEST = {
  id: 3,
  node: NODE,
  category: { id: 1, code: 'natural', name: 'Natural' },
  description: null,
  additional_observations: null,
  verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
  photos: [PHOTO],
};
const PAGE = { items: [DEST], total: 31, limit: 12, offset: 12 };

interface Call {
  key: string;
  body: unknown;
  auth: string | null;
  contentType: string | null;
}

/** Backend simulado: responde según «MÉTODO ruta?query» y registra cada llamada. */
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
      const headers = new Headers(init?.headers);
      const raw = init?.body;
      const body: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw instanceof FormData ? raw : undefined;
      calls.push({ key, body, auth: headers.get('Authorization'), contentType: headers.get('Content-Type') });
      const route = routes[key];
      return route ? route(body) : json(404, { detail: 'No encontrado' });
    },
  });
  return { service: createDestinationsService(http), calls, session };
}

async function rejectsWith(promise: Promise<unknown>, status: number): Promise<HttpError> {
  let captured: HttpError | null = null;
  await assert.rejects(promise, (e: unknown) => {
    captured = e as HttpError;
    return e instanceof HttpError && e.status === status;
  });
  return captured as unknown as HttpError;
}

test('el listado envía los filtros y la paginación reales y omite los vacíos', async () => {
  const { service, calls } = setup({
    'GET /api/v1/tourist-destinations?name=Tutu&category_id=1&municipality_id=4&verification_status_id=2&limit=12&offset=12': () => json(200, PAGE),
  });
  const page = await service.list({ name: '  Tutu ', categoryId: 1, municipalityId: 4, verificationStatusId: 2, limit: 12, offset: 12 });
  assert.equal(page.total, 31);
  assert.equal(page.items[0]?.node.name, 'Cascada de Tutunendo');
  assert.equal(calls.length, 1);

  const plain = setup({ 'GET /api/v1/tourist-destinations?limit=12&offset=0': () => json(200, { items: [], total: 0, limit: 12, offset: 0 }) });
  const none = await plain.service.list({ name: '   ', limit: 12, offset: 0 });
  assert.deepEqual(none.items, []);
  assert.equal(none.total, 0);
});

test('el detalle conserva los valores nulos y la ruta de la imagen se resuelve contra el backend', async () => {
  const { service } = setup({ 'GET /api/v1/tourist-destinations/3': () => json(200, DEST) });
  const d = await service.get(3);
  assert.equal(d.node.latitude, null);
  assert.equal(d.description, null);
  assert.equal(service.photoUrl(PHOTO), '/api/v1/nodes/5/photos/9/content');
});

test('consulta las categorías y los estados de verificación del catálogo', async () => {
  const cat = [{ id: 1, code: 'natural', name: 'Natural', description: null }];
  const { service } = setup({
    'GET /api/v1/catalogs/destination-categories': () => json(200, cat),
    'GET /api/v1/catalogs/verification-statuses': () => json(200, [{ id: 1, code: 'pending', name: 'Pendiente', description: 'x' }]),
  });
  assert.deepEqual(await service.categories(), cat);
  assert.equal((await service.verificationStatuses())[0]?.code, 'pending');
});

test('una respuesta con otra estructura se rechaza en lugar de mostrarse', async () => {
  const { service } = setup({ 'GET /api/v1/tourist-destinations/3': () => json(200, { ...DEST, node: { id: 5 } }) });
  const error = await rejectsWith(service.get(3), 200);
  assert.equal(error.code, 'respuesta_invalida');
});

test('registrar envía solo los campos del contrato, sin estado de verificación', async () => {
  const { service, calls } = setup({ 'POST /api/v1/tourist-destinations': () => json(201, DEST) });
  await service.create({ nodeId: 5, categoryId: 1, description: null, additionalObservations: 'Temporada seca' });
  assert.deepEqual(calls[0]?.body, { node_id: 5, category_id: 1, description: null, additional_observations: 'Temporada seca' });
  assert.equal(calls[0]?.auth, 'Bearer jwt-gestor');
});

test('registrar: nodo inexistente o archivado, categoría inexistente y nodo con perfil', async () => {
  const cases: Array<[number, string]> = [
    [400, 'El nodo indicado no existe o está archivado.'],
    [400, 'La categoría turística indicada no existe.'],
    [409, 'El nodo ya tiene un perfil turístico.'],
    [409, 'El nodo ya tiene un perfil turístico archivado; no se puede registrar otro.'],
  ];
  for (const [status, detail] of cases) {
    const { service } = setup({ 'POST /api/v1/tourist-destinations': () => json(status, { detail }) });
    const error = await rejectsWith(service.create({ nodeId: 5, categoryId: 1, description: null, additionalObservations: null }), status);
    assert.equal(toUiError(error).message, detail);
  }
});

test('un 422 se traduce a errores por campo del formulario', async () => {
  const { service } = setup({
    'POST /api/v1/tourist-destinations': () =>
      json(422, { detail: [{ type: 'string_too_long', loc: ['body', 'description'], msg: 'String should have at most 10000 characters' }] }),
  });
  const ui = toUiError(await rejectsWith(service.create({ nodeId: 5, categoryId: 1, description: 'x', additionalObservations: null }), 422));
  assert.equal(ui.message, 'Revisa los campos marcados.');
  assert.ok(ui.fieldErrors.descripcion);
});

test('editar envía solo los campos admitidos que cambian; null borra el texto', async () => {
  const { service, calls } = setup({ 'PATCH /api/v1/tourist-destinations/3': () => json(200, DEST) });
  await service.update(3, { description: null });
  assert.deepEqual(calls[0]?.body, { description: null });
  await service.update(3, { categoryId: 2, additionalObservations: 'Nueva' });
  assert.deepEqual(calls[1]?.body, { category_id: 2, additional_observations: 'Nueva' });
});

test('archivar usa DELETE; inexistente da 404 y sin permiso 403 sin cerrar la sesión', async () => {
  const ok = setup({ 'DELETE /api/v1/tourist-destinations/3': () => empty(204) });
  await ok.service.archive(3);
  assert.equal(ok.calls[0]?.key, 'DELETE /api/v1/tourist-destinations/3');

  const missing = setup({ 'DELETE /api/v1/tourist-destinations/99': () => json(404, { detail: 'El destino turístico solicitado no existe.' }) });
  assert.equal(toUiError(await rejectsWith(missing.service.archive(99), 404)).message, 'El destino turístico solicitado no existe.');

  const denied = setup({ 'DELETE /api/v1/tourist-destinations/3': () => json(403, { detail: 'No tiene permisos para realizar esta acción.' }) });
  await rejectsWith(denied.service.archive(3), 403);
  assert.equal(denied.session.token(), 'jwt-gestor');
});

test('un 401 con token cierra la sesión una sola vez', async () => {
  const { service, session } = setup({ 'PATCH /api/v1/tourist-destinations/3': () => json(401, { detail: 'Token inválido.' }) });
  const reasons: string[] = [];
  session.subscribe((r) => reasons.push(r));
  const error = await rejectsWith(service.update(3, { categoryId: 2 }), 401);
  assert.equal(toUiError(error).message, 'Tu sesión no es válida o caducó. Inicia sesión de nuevo.');
  assert.equal(session.token(), null);
  assert.deepEqual(reasons, ['expirada']);
});

test('las consultas públicas funcionan sin sesión y no envían token', async () => {
  const { service, calls } = setup({ 'GET /api/v1/tourist-destinations?limit=12&offset=0': () => json(200, PAGE) }, null);
  await service.list({ limit: 12, offset: 0 });
  assert.equal(calls[0]?.auth, null);
});

test('fotografías: listar, subir con FormData, marcar principal y eliminar', async () => {
  const { service, calls } = setup({
    'GET /api/v1/nodes/5/photos': () => json(200, [PHOTO]),
    'POST /api/v1/nodes/5/photos': () => json(201, PHOTO),
    'PATCH /api/v1/nodes/5/photos/9': () => json(200, PHOTO),
    'DELETE /api/v1/nodes/5/photos/9': () => empty(204),
  });
  assert.equal((await service.photos(5)).length, 1);

  const file = new File([new Uint8Array([1, 2, 3])], 'foto.webp', { type: 'image/webp' });
  await service.uploadPhoto(5, { file, description: 'Vista', isPrimary: true });
  const form = calls[1]?.body;
  assert.ok(form instanceof FormData);
  assert.equal((form.get('file') as File).name, 'foto.webp');
  assert.equal(form.get('description'), 'Vista');
  assert.equal(form.get('is_primary'), 'true');
  assert.equal(calls[1]?.contentType, null, 'el navegador fija el multipart');

  await service.updatePhoto(5, 9, { isPrimary: true });
  assert.deepEqual(calls[2]?.body, { is_primary: true });
  await service.deletePhoto(5, 9);
  assert.equal(calls[3]?.key, 'DELETE /api/v1/nodes/5/photos/9');
});

test('fotografías: sin descripción no se envía el campo; formato o tamaño rechazados muestran el mensaje', async () => {
  const { service, calls } = setup({ 'POST /api/v1/nodes/5/photos': () => json(415, { detail: 'Formato de imagen no admitido.' }) });
  const file = new File([new Uint8Array([1])], 'x.bmp', { type: 'image/bmp' });
  const error = await rejectsWith(service.uploadPhoto(5, { file, description: null, isPrimary: false }), 415);
  const form = calls[0]?.body as FormData;
  assert.equal(form.get('description'), null);
  assert.equal(toUiError(error).message, 'Formato de imagen no admitido.');
});

test('verificaciones: historial y registro con el estado del catálogo', async () => {
  const entry = { id: 1, verification_status: { id: 3, code: 'verified', name: 'Verificado' }, verification_notes: null, verified_by: 2, verified_at: '2026-12-10T12:00:00Z' };
  const { service, calls } = setup({
    'GET /api/v1/tourist-destinations/3/verifications': () => json(200, [entry]),
    'POST /api/v1/tourist-destinations/3/verifications': () => json(201, entry),
  });
  assert.equal((await service.verifications(3))[0]?.verification_status.code, 'verified');
  await service.recordVerification(3, 3, null);
  assert.deepEqual(calls[1]?.body, { verification_status_id: 3, verification_notes: null });
});
