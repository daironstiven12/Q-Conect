import assert from 'node:assert/strict';
import { test } from 'node:test';
import { permisosConexiones } from './permisosConexiones.ts';

// Permisos sembrados en el backend para cada rol (database/Q_Conecta_schema_inicial.sql).
const USUARIO = ['destinations.read', 'connections.read', 'profile.manage'];
const GESTOR = [...USUARIO, 'nodes.create', 'nodes.update', 'nodes.delete', 'destinations.create', 'destinations.update', 'destinations.delete', 'connections.create', 'connections.update', 'connections.delete', 'media.manage', 'sources.manage', 'verifications.manage'];

test('sin sesión o con el rol usuario solo queda la consulta pública', () => {
  for (const user of [null, { rol: 'usuario' as const, permisos: USUARIO }]) {
    assert.deepEqual(permisosConexiones(user), { crear: false, editar: false, archivar: false, verificar: false });
  }
});

test('el gestor y el superadministrador tienen las acciones que autoriza el backend', () => {
  const all = { crear: true, editar: true, archivar: true, verificar: true };
  assert.deepEqual(permisosConexiones({ rol: 'gestor_conectividad', permisos: GESTOR }), all);
  assert.deepEqual(permisosConexiones({ rol: 'superadministrador', permisos: [...GESTOR, 'users.read', 'audit.read'] }), all);
});

test('connections.read no habilita ninguna escritura', () => {
  assert.deepEqual(permisosConexiones({ rol: 'gestor_conectividad', permisos: ['connections.read'] }), { crear: false, editar: false, archivar: false, verificar: false });
});

test('cada permiso habilita solo su acción: un gestor no puede todo por su rol', () => {
  assert.deepEqual(permisosConexiones({ rol: 'gestor_conectividad', permisos: ['connections.update'] }), { crear: false, editar: true, archivar: false, verificar: false });
  assert.deepEqual(permisosConexiones({ rol: 'gestor_conectividad', permisos: ['connections.delete', 'verifications.manage'] }), { crear: false, editar: false, archivar: true, verificar: true });
});
