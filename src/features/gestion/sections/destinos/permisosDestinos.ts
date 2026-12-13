import { puedeAcceder } from '../../../auth/access.ts';
import type { AuthUser, Permiso } from '../../../auth/types.ts';

/**
 * Acciones de Destinos que la interfaz ofrece según los permisos reales (/auth/me). Solo
 * ocultan controles: el backend sigue validando cada operación.
 * - Destinos y fotografías: nodes.create, nodes.update y nodes.delete.
 * - Verificaciones (historial y registro): verifications.manage.
 */
export function permisosDestinos(user: Pick<AuthUser, 'rol' | 'permisos'> | null) {
  const has = (permiso: Permiso) => puedeAcceder(user, { permisos: [permiso] });
  return {
    crear: has('nodes.create'),
    editar: has('nodes.update'),
    archivar: has('nodes.delete'),
    subirFotos: has('nodes.create'),
    editarFotos: has('nodes.update'),
    eliminarFotos: has('nodes.delete'),
    verificar: has('verifications.manage'),
  };
}
export type PermisosDestinos = ReturnType<typeof permisosDestinos>;
