import assert from 'node:assert/strict';
import { test } from 'node:test';
import { permisosDestinos } from './permisosDestinos.ts';

// Permisos sembrados en el backend para cada rol.
const USUARIO = ['destinations.read', 'connections.read', 'profile.manage'];
const GESTOR = [...USUARIO, 'nodes.create', 'nodes.update', 'nodes.delete', 'destinations.create', 'destinations.update', 'destinations.delete', 'connections.create', 'connections.update', 'connections.delete', 'media.manage', 'sources.manage', 'verifications.manage'];

test('sin sesión o con el rol usuario no hay controles administrativos', () => {
  for (const user of [null, { rol: 'usuario' as const, permisos: USUARIO }]) {
    assert.deepEqual(Object.values(permisosDestinos(user)), [false, false, false, false, false, false, false]);
  }
});

test('el gestor y el superadministrador tienen las acciones que autoriza el backend', () => {
  const all = { crear: true, editar: true, archivar: true, subirFotos: true, editarFotos: true, eliminarFotos: true, verificar: true };
  assert.deepEqual(permisosDestinos({ rol: 'gestor_conectividad', permisos: GESTOR }), all);
  assert.deepEqual(permisosDestinos({ rol: 'superadministrador', permisos: [...GESTOR, 'users.read', 'audit.read'] }), all);
});

test('destinations.* no basta: el backend exige nodes.* para destinos y fotografías', () => {
  const p = permisosDestinos({ rol: 'gestor_conectividad', permisos: ['destinations.create', 'destinations.update', 'destinations.delete', 'media.manage'] });
  assert.equal(p.crear || p.editar || p.archivar || p.subirFotos, false);
});

test('cada permiso habilita solo su acción', () => {
  const p = permisosDestinos({ rol: 'gestor_conectividad', permisos: ['nodes.update', 'verifications.manage'] });
  assert.deepEqual(p, { crear: false, editar: true, archivar: false, subirFotos: false, editarFotos: true, eliminarFotos: false, verificar: true });
});
