import { puedeAcceder } from '../../../auth/access.ts';
import type { AuthUser, Permiso } from '../../../auth/types.ts';

/**
 * Acciones de Conexiones que la interfaz ofrece según los permisos reales (/auth/me). Solo
 * ocultan controles: el backend vuelve a autorizar cada operación (app/api/v1/endpoints/connections.py).
 * - Registrar: connections.create.
 * - Editar nodos y direccionalidad, sentidos y alternativas: connections.update.
 * - Archivar: connections.delete.
 * - Historial y registro de verificaciones: verifications.manage.
 * La consulta es pública y no depende de ningún permiso.
 */
export function permisosConexiones(user: Pick<AuthUser, 'rol' | 'permisos'> | null) {
  const has = (permiso: Permiso) => puedeAcceder(user, { permisos: [permiso] });
  return {
    crear: has('connections.create'),
    editar: has('connections.update'),
    archivar: has('connections.delete'),
    verificar: has('verifications.manage'),
  };
}
export type PermisosConexiones = ReturnType<typeof permisosConexiones>;
