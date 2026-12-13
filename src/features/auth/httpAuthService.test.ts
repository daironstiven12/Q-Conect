import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHttpClient } from '../../services/api/httpClient.ts';
import { createMemoryStorage, createSessionStore } from '../../services/api/sessionStore.ts';
import { HttpAuthService } from './httpAuthService.ts';
import type { AuthError } from './types.ts';

type Route = (body: unknown, headers: Headers) => Response;

const ME = { id: 7, first_name: 'Ana', last_name: 'Mosquera', email: 'ana@prueba.test', role: 'gestor_conectividad', permissions: ['nodes.create', 'connections.update'] };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

/** Backend simulado: responde según "MÉTODO ruta" y registra cada llamada. */
function setup(routes: Record<string, Route>) {
  const calls: Array<{ key: string; body: unknown; auth: string | null }> = [];
  const session = createSessionStore(createMemoryStorage());
  const http = createHttpClient({
    baseUrl: '',
    timeoutMs: 1000,
    getAccessToken: () => session.token(),
    onUnauthorized: (token) => session.expire(token),
    fetchImpl: async (input, init) => {
      const key = `${init?.method ?? 'GET'} ${String(input)}`;
      const headers = new Headers(init?.headers);
      const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ key, body, auth: headers.get('Authorization') });
      const route = routes[key];
      return route ? route(body, headers) : json(404, { detail: 'No encontrado' });
    },
  });
  return { service: new HttpAuthService(http, session), session, calls };
}

async function rejectsAuth(promise: Promise<unknown>, code: AuthError['code']): Promise<AuthError> {
  let captured: AuthError | null = null;
  await assert.rejects(promise, (error: AuthError) => { captured = error; return error.code === code; });
  return captured as unknown as AuthError;
}

test('inicia sesión, guarda el token y recupera el usuario con Bearer', async () => {
  const { service, session, calls } = setup({
    'POST /api/v1/auth/login': () => json(200, { access_token: 'jwt-1', token_type: 'bearer', expires_in: 1800 }),
    'GET /api/v1/auth/me': () => json(200, ME),
  });
  const user = await service.iniciarSesion(' ana@prueba.test ', 'secreta123');
  assert.deepEqual(calls[0], { key: 'POST /api/v1/auth/login', body: { email: 'ana@prueba.test', password: 'secreta123' }, auth: null });
  assert.equal(calls[1]?.auth, 'Bearer jwt-1');
  assert.equal(session.token(), 'jwt-1');
  assert.deepEqual(user, { id: '7', nombre: 'Ana', apellido: 'Mosquera', correo: 'ana@prueba.test', rol: 'gestor_conectividad', habilitado: true, correoVerificado: null, permisos: ['nodes.create', 'connections.update'] });
});

test('credenciales incorrectas y cuenta inactiva no guardan sesión', async () => {
  const wrong = setup({ 'POST /api/v1/auth/login': () => json(401, { detail: 'Correo electrónico o contraseña incorrectos.' }) });
  await rejectsAuth(wrong.service.iniciarSesion('a@b.co', 'x'), 'credenciales_incorrectas');
  assert.equal(wrong.session.token(), null);
  const inactive = setup({ 'POST /api/v1/auth/login': () => json(403, { detail: 'La cuenta de usuario está inactiva.' }) });
  await rejectsAuth(inactive.service.iniciarSesion('a@b.co', 'x'), 'cuenta_inactiva');
  const limited = setup({ 'POST /api/v1/auth/login': () => json(429, { detail: 'Demasiados intentos.' }) });
  const error = await rejectsAuth(limited.service.iniciarSesion('a@b.co', 'x'), 'demasiados_intentos');
  assert.equal(error.message, 'Demasiados intentos.');
});

test('registro: cuerpo del contrato, correo duplicado y validación por campo', async () => {
  const ok = setup({ 'POST /api/v1/auth/register': () => json(201, { ...ME, role: 'usuario', permissions: [], verification_email_sent: true }) });
  const creada = await ok.service.registrar({ nombre: ' Ana ', apellido: 'Mosquera', correo: 'ana@prueba.test', contraseña: 'secreta123' });
  assert.deepEqual(creada, { correo: ME.email, codigoEnviado: true });
  assert.deepEqual(ok.calls[0]?.body, { first_name: 'Ana', last_name: 'Mosquera', email: 'ana@prueba.test', password: 'secreta123' });
  assert.equal(ok.calls[0]?.auth, null);

  const dup = setup({ 'POST /api/v1/auth/register': () => json(409, { detail: 'Ya existe una cuenta registrada con este correo electrónico.' }) });
  await rejectsAuth(dup.service.registrar({ nombre: 'A', apellido: 'B', correo: 'a@b.co', contraseña: 'secreta123' }), 'correo_duplicado');

  const invalid = setup({ 'POST /api/v1/auth/register': () => json(422, { detail: [{ type: 'x', loc: ['body', 'password'], msg: 'muy corta' }] }) });
  const error = await rejectsAuth(invalid.service.registrar({ nombre: 'A', apellido: 'B', correo: 'a@b.co', contraseña: 'x' }), 'validacion');
  assert.deepEqual(error.fieldErrors, { contraseña: ['muy corta'] });
});

test('sin token no consulta /auth/me; con token rechazado cierra la sesión', async () => {
  const { service, session, calls } = setup({ 'GET /api/v1/auth/me': () => json(401, { detail: 'El token de acceso no es válido o ha expirado.' }) });
  assert.equal(await service.obtenerUsuario(), null);
  assert.equal(calls.length, 0);
  session.save('jwt-viejo', 1800);
  assert.equal(await service.obtenerUsuario(), null);
  assert.equal(session.token(), null);
});

test('cuenta desactivada después del login: descarta la sesión', async () => {
  const { service, session } = setup({ 'GET /api/v1/auth/me': () => json(403, { detail: 'La cuenta de usuario está inactiva.' }) });
  session.save('jwt-1', 1800);
  await rejectsAuth(service.obtenerUsuario(), 'cuenta_inactiva');
  assert.equal(session.token(), null);
});

test('un fallo de red al recuperar la sesión conserva el token para reintentar', async () => {
  const session = createSessionStore(createMemoryStorage());
  const http = createHttpClient({ baseUrl: '', timeoutMs: 1000, getAccessToken: () => session.token(), fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
  session.save('jwt-1', 1800);
  await rejectsAuth(new HttpAuthService(http, session).obtenerUsuario(), 'error_red');
  assert.equal(session.token(), 'jwt-1');
});

test('verificación y restablecimiento: enlace inválido', async () => {
  const detail = { detail: 'El enlace no es válido, ya fue utilizado o ha expirado.' };
  const { service, calls } = setup({
    'POST /api/v1/auth/verify-email': () => json(400, detail),
    'POST /api/v1/auth/reset-password': () => json(400, detail),
  });
  await rejectsAuth(service.verificarCorreo('abc'), 'enlace_invalido');
  await rejectsAuth(service.restablecerContrasena('abc', 'nueva-clave-1'), 'enlace_invalido');
  assert.deepEqual(calls.map((c) => c.body), [{ token: 'abc' }, { token: 'abc', new_password: 'nueva-clave-1' }]);
});

test('registro: informa cuando Brevo no aceptó el código', async () => {
  const { service } = setup({ 'POST /api/v1/auth/register': () => json(201, { ...ME, role: 'usuario', permissions: [], verification_email_sent: false }) });
  const creada = await service.registrar({ nombre: 'Ana', apellido: 'Mosquera', correo: 'ana@prueba.test', contraseña: 'secreta123' });
  assert.equal(creada.codigoEnviado, false);
});

test('verificación por código: envía correo y código, y traduce los rechazos', async () => {
  const ok = setup({ 'POST /api/v1/auth/verify-email-code': () => json(200, { message: 'ok' }) });
  await ok.service.verificarCodigo(' ana@prueba.test ', '042137');
  assert.deepEqual(ok.calls[0]?.body, { email: 'ana@prueba.test', code: '042137' });
  assert.equal(ok.calls[0]?.auth, null);

  const wrong = setup({ 'POST /api/v1/auth/verify-email-code': () => json(400, { detail: 'El código de verificación no es correcto.' }) });
  const error = await rejectsAuth(wrong.service.verificarCodigo('ana@prueba.test', '000000'), 'codigo_invalido');
  assert.equal(error.message, 'El código de verificación no es correcto.');

  const agotado = setup({ 'POST /api/v1/auth/verify-email-code': () => json(429, { detail: 'Se superó el número de intentos permitidos. Solicite un código nuevo.' }) });
  await rejectsAuth(agotado.service.verificarCodigo('ana@prueba.test', '000000'), 'demasiados_intentos');
});

test('reenvío: un rechazo de Brevo se informa con el mensaje del backend', async () => {
  const { service } = setup({ 'POST /api/v1/auth/resend-verification': () => json(503, { detail: 'No fue posible enviar el correo de verificación. Intente de nuevo más tarde.' }) });
  const error = await rejectsAuth(service.reenviarVerificacion('ana@prueba.test'), 'envio_fallido');
  assert.match(error.message, /No fue posible enviar/);
});

test('recuperación y reenvío envían solo el correo', async () => {
  const accepted = () => json(202, { message: 'ok' });
  const { service, calls } = setup({ 'POST /api/v1/auth/forgot-password': accepted, 'POST /api/v1/auth/resend-verification': accepted });
  await service.solicitarRecuperacion(' ana@prueba.test ');
  await service.reenviarVerificacion('ana@prueba.test');
  assert.deepEqual(calls.map((c) => c.body), [{ email: 'ana@prueba.test' }, { email: 'ana@prueba.test' }]);
});

test('cambio de contraseña: contraseña actual incorrecta y cierre tras el éxito', async () => {
  const wrong = setup({ 'POST /api/v1/profile/change-password': () => json(400, { detail: 'La contraseña actual no es correcta.' }) });
  wrong.session.save('jwt-1', 1800);
  await rejectsAuth(wrong.service.cambiarContrasena('mala', 'nueva-clave-1', 'nueva-clave-1'), 'contrasena_actual_incorrecta');
  assert.equal(wrong.session.token(), 'jwt-1');

  const ok = setup({ 'POST /api/v1/profile/change-password': () => json(200, { message: 'ok' }) });
  ok.session.save('jwt-1', 1800);
  await ok.service.cambiarContrasena('actual-1', 'nueva-clave-1', 'nueva-clave-1');
  assert.deepEqual(ok.calls[0]?.body, { current_password: 'actual-1', new_password: 'nueva-clave-1', new_password_confirmation: 'nueva-clave-1' });
  assert.equal(ok.session.token(), null);
});

test('cierre de sesión local: borra el token sin llamar al backend', async () => {
  const { service, session, calls } = setup({});
  session.save('jwt-1', 1800);
  service.cerrarSesion();
  assert.equal(session.token(), null);
  assert.equal(calls.length, 0);
});

test('un rol desconocido se rechaza como respuesta inválida', async () => {
  const { service } = setup({
    'POST /api/v1/auth/login': () => json(200, { access_token: 'jwt-1', token_type: 'bearer', expires_in: 1800 }),
    'GET /api/v1/auth/me': () => json(200, { ...ME, role: 'admin_inventado' }),
  });
  await rejectsAuth(service.iniciarSesion('a@b.co', 'x'), 'desconocido');
});
