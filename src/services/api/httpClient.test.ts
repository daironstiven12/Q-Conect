import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { HttpError, buildQueryString, createHttpClient } from './httpClient.ts';

const schema = z.object({ status: z.string() });

function client(fetchImpl: typeof fetch, timeoutMs = 1000) {
  return createHttpClient({ baseUrl: 'http://api.test/', timeoutMs, fetchImpl });
}

async function rejectsWith(promise: Promise<unknown>, code: string, status: number | null = null) {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof HttpError);
    assert.equal(error.code, code);
    assert.equal(error.status, status);
    return true;
  });
}

test('entrega la respuesta validada y no envía credenciales', async () => {
  let init: RequestInit | undefined;
  const http = client(async (_input, options) => {
    init = options;
    return new Response('{"status":"ok"}', { status: 200 });
  });
  assert.deepEqual(await http.get('/api/v1/health', { schema }), { status: 'ok' });
  assert.equal(init?.credentials, 'omit');
  assert.equal(new Headers(init?.headers).has('Authorization'), false);
});

test('usa el detalle del backend en los errores HTTP', async () => {
  const http = client(async () => new Response('{"detail":"El nodo no existe."}', { status: 404 }));
  await assert.rejects(http.get('/x', { schema }), /El nodo no existe/);
  await rejectsWith(http.get('/x', { schema }), 'no_encontrado', 404);
});

test('distingue respuestas vacías, no JSON y con otra estructura', async () => {
  await rejectsWith(
    client(async () => new Response('', { status: 200 })).get('/x', { schema }),
    'respuesta_vacia',
    200,
  );
  await rejectsWith(
    client(async () => new Response('<html>', { status: 200 })).get('/x', { schema }),
    'respuesta_invalida',
    200,
  );
  await rejectsWith(
    client(async () => new Response('{"otro":1}', { status: 200 })).get('/x', { schema }),
    'respuesta_invalida',
    200,
  );
});

test('informa falta de red y tiempo agotado', async () => {
  await rejectsWith(
    client(async () => {
      throw new TypeError('Failed to fetch');
    }).get('/x', { schema }),
    'red_no_disponible',
  );
  const slow = client(
    (_input, options) =>
      new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        );
      }),
    20,
  );
  await rejectsWith(slow.get('/x', { schema }), 'tiempo_agotado');
});

test('construye la consulta omitiendo valores vacíos y resuelve rutas', () => {
  assert.equal(
    buildQueryString({ municipality_id: 1, name: '', has_location: true, extra: null }),
    '?municipality_id=1&has_location=true',
  );
  assert.equal(buildQueryString(), '');
  const http = client(async () => new Response('{}'));
  assert.equal(http.resolveUrl('/api/v1/x'), 'http://api.test/api/v1/x');
  assert.equal(http.resolveUrl('https://cdn.test/a.webp'), 'https://cdn.test/a.webp');
});

function authClient(fetchImpl: typeof fetch, token: string | null, unauthorized: string[] = []) {
  return createHttpClient({
    baseUrl: '',
    timeoutMs: 1000,
    fetchImpl,
    getAccessToken: () => token,
    onUnauthorized: (t) => unauthorized.push(t),
  });
}

test('envía el token como Bearer y el cuerpo como JSON', async () => {
  let init: RequestInit | undefined;
  const http = authClient(async (_input, options) => {
    init = options;
    return new Response('{"status":"ok"}', { status: 200 });
  }, 'jwt-1');
  await http.request('POST', '/x', { schema, body: { a: 1 } });
  const headers = new Headers(init?.headers);
  assert.equal(init?.method, 'POST');
  assert.equal(headers.get('Authorization'), 'Bearer jwt-1');
  assert.equal(headers.get('Content-Type'), 'application/json');
  assert.equal(init?.body, '{"a":1}');
  assert.equal(init?.credentials, 'omit');
});

test('auth: false no envía el token', async () => {
  let init: RequestInit | undefined;
  const http = authClient(async (_input, options) => {
    init = options;
    return new Response(null, { status: 204 });
  }, 'jwt-1');
  await http.send('POST', '/login', { body: {}, auth: false });
  assert.equal(new Headers(init?.headers).has('Authorization'), false);
});

test('FormData se envía sin Content-Type propio', async () => {
  let init: RequestInit | undefined;
  const http = authClient(async (_input, options) => {
    init = options;
    return new Response(null, { status: 204 });
  }, null);
  const form = new FormData();
  form.append('file', new Blob(['x']), 'a.jpg');
  await http.send('POST', '/fotos', { body: form });
  assert.equal(new Headers(init?.headers).has('Content-Type'), false);
  assert.equal(init?.body, form);
});

test('PATCH, PUT y DELETE usan el método pedido', async () => {
  const methods: string[] = [];
  const http = authClient(async (_input, options) => {
    methods.push(options?.method ?? '');
    return new Response(null, { status: 204 });
  }, null);
  await http.send('PATCH', '/x', { body: {} });
  await http.send('PUT', '/x', { body: {} });
  await http.send('DELETE', '/x');
  assert.deepEqual(methods, ['PATCH', 'PUT', 'DELETE']);
});

test('un 401 con token avisa una vez por solicitud; sin token no avisa', async () => {
  const unauthorized: string[] = [];
  const reply = async () => new Response('{"detail":"El token de acceso no es válido o ha expirado."}', { status: 401 });
  await rejectsWith(authClient(reply, 'jwt-1', unauthorized).get('/x', { schema }), 'no_autenticado', 401);
  await rejectsWith(authClient(reply, null, unauthorized).get('/x', { schema }), 'no_autenticado', 401);
  await rejectsWith(authClient(reply, 'jwt-1', unauthorized).send('POST', '/login', { auth: false }), 'no_autenticado', 401);
  assert.deepEqual(unauthorized, ['jwt-1']);
});

test('clasifica 403, 409, 429 y 500', async () => {
  const cases: Array<[number, string]> = [[403, 'sin_permiso'], [409, 'conflicto'], [429, 'demasiadas_solicitudes'], [500, 'error_servidor'], [503, 'error_servidor'], [418, 'respuesta_http']];
  for (const [status, code] of cases) {
    const http = authClient(async () => new Response('{"detail":"x"}', { status }), null);
    await rejectsWith(http.send('POST', '/x'), code, status);
  }
});

test('un 422 entrega los errores por campo sin valores enviados', async () => {
  const http = authClient(async () => new Response(JSON.stringify({ detail: [
    { type: 'string_too_short', loc: ['body', 'password'], msg: 'String should have at least 8 characters' },
    { type: 'value_error', loc: ['body', 'email'], msg: 'value is not a valid email address' },
  ] }), { status: 422 }), null);
  await assert.rejects(http.send('POST', '/x'), (error: unknown) => {
    assert.ok(error instanceof HttpError);
    assert.equal(error.code, 'datos_invalidos');
    assert.deepEqual(error.fieldErrors, {
      password: ['String should have at least 8 characters'],
      email: ['value is not a valid email address'],
    });
    return true;
  });
});

test('una señal ya cancelada no llega a enviar la solicitud útil', async () => {
  const controller = new AbortController();
  controller.abort();
  const http = authClient((_input, options) => new Promise((_resolve, reject) => {
    if (options?.signal?.aborted) reject(new DOMException('Aborted', 'AbortError'));
  }), null);
  await rejectsWith(http.send('POST', '/x', { signal: controller.signal }), 'solicitud_cancelada');
});
