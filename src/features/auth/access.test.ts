import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCESOS, decidirAcceso, puedeAcceder } from './access.ts';
import { PERMISOS, type AuthUser, type Rol } from './types.ts';

// Permisos de cada rol según database/Q_Conecta_schema_inicial.sql (role_permissions).
const USUARIO = ['destinations.read', 'connections.read', 'profile.manage'];
const GESTOR = [...USUARIO, 'nodes.create', 'nodes.update', 'nodes.delete', 'destinations.create', 'destinations.update', 'destinations.delete', 'connections.create', 'connections.update', 'connections.delete', 'media.manage', 'sources.manage', 'verifications.manage'];

function user(rol: Rol, permisos: string[]): AuthUser {
  return { id: '1', nombre: 'A', apellido: 'B', correo: 'a@b.co', rol, habilitado: true, correoVerificado: null, permisos };
}

test('ningún acceso usa permisos que no existan en el backend', () => {
  for (const acceso of Object.values(ACCESOS)) {
    for (const permiso of 'permisos' in acceso ? acceso.permisos : []) assert.ok((PERMISOS as readonly string[]).includes(permiso), permiso);
  }
});

test('usuario general: solo rutas autenticadas', () => {
  const u = user('usuario', USUARIO);
  assert.equal(puedeAcceder(u, ACCESOS.autenticado), true);
  assert.equal(puedeAcceder(u, ACCESOS.gestionConectividad), false);
  assert.equal(puedeAcceder(u, ACCESOS.usuarios), false);
});

test('gestor: gestión territorial, no administración general', () => {
  const g = user('gestor_conectividad', GESTOR);
  for (const key of ['panel', 'gestionConectividad', 'gestorDestinos', 'gestorConexiones', 'gestorFuentes', 'gestorVerificaciones'] as const) assert.equal(puedeAcceder(g, ACCESOS[key]), true, key);
  for (const key of ['superadmin', 'usuarios', 'roles', 'permisos', 'catalogos', 'auditoria'] as const) assert.equal(puedeAcceder(g, ACCESOS[key]), false, key);
});

test('un gestor al que se retiran permisos pierde la pantalla correspondiente', () => {
  const g = user('gestor_conectividad', GESTOR.filter((p) => !p.startsWith('connections.')));
  assert.equal(puedeAcceder(g, ACCESOS.gestorConexiones), false);
  assert.equal(puedeAcceder(g, ACCESOS.gestorDestinos), true);
});

test('superadministrador con todos los permisos accede a todo', () => {
  const s = user('superadministrador', [...PERMISOS]);
  for (const [key, acceso] of Object.entries(ACCESOS)) assert.equal(puedeAcceder(s, acceso), true, key);
});

test('decisión de la ruta protegida según el estado de la sesión', () => {
  const g = user('gestor_conectividad', GESTOR);
  assert.equal(decidirAcceso('inicializando', null, ACCESOS.panel), 'esperar');
  assert.equal(decidirAcceso('error', null, ACCESOS.panel), 'error');
  assert.equal(decidirAcceso('anonimo', null, ACCESOS.panel), 'iniciar_sesion');
  assert.equal(decidirAcceso('expirada', null, ACCESOS.panel), 'caducada');
  assert.equal(decidirAcceso('autenticado', g, ACCESOS.usuarios), 'denegado');
  assert.equal(decidirAcceso('autenticado', g, ACCESOS.panel), 'permitido');
});
