import type { AuthUser, Permiso, Rol } from './types.ts';

/**
 * Requisito de acceso a una pantalla. Cumple si el usuario tiene alguno de los roles (si se
 * indican) y alguno de los permisos (si se indican). Solo decide qué se muestra: el backend
 * vuelve a autorizar cada operación.
 */
export interface Acceso {
  roles?: readonly Rol[];
  permisos?: readonly Permiso[];
}

const GESTORES: readonly Rol[] = ['gestor_conectividad', 'superadministrador'];
const SUPERADMIN: readonly Rol[] = ['superadministrador'];

// El backend exige nodes.* para nodos, municipios, perfiles turísticos y sus fotografías.
const NODOS: readonly Permiso[] = ['nodes.create', 'nodes.update', 'nodes.delete'];
const CONEXIONES: readonly Permiso[] = ['connections.create', 'connections.update', 'connections.delete'];

/** Correspondencia explícita entre pantallas y permisos reales (app/dependencies). */
export const ACCESOS = {
  autenticado: {},
  panel: { roles: GESTORES },
  gestionConectividad: {
    roles: GESTORES,
    permisos: [...NODOS, ...CONEXIONES, 'media.manage', 'sources.manage', 'verifications.manage'],
  },
  gestorDestinos: { roles: GESTORES, permisos: NODOS },
  gestorConexiones: { roles: GESTORES, permisos: CONEXIONES },
  gestorFuentes: { roles: GESTORES, permisos: ['sources.manage'] },
  gestorVerificaciones: { roles: GESTORES, permisos: ['verifications.manage'] },
  superadmin: { roles: SUPERADMIN },
  usuarios: { roles: SUPERADMIN, permisos: ['users.read'] },
  roles: { roles: SUPERADMIN, permisos: ['roles.manage'] },
  permisos: { roles: SUPERADMIN, permisos: ['permissions.manage'] },
  catalogos: { roles: SUPERADMIN, permisos: ['system.manage'] },
  auditoria: { roles: SUPERADMIN, permisos: ['audit.read'] },
} as const satisfies Record<string, Acceso>;

export function puedeAcceder(user: Pick<AuthUser, 'rol' | 'permisos'> | null, acceso: Acceso): boolean {
  if (!user) return false;
  if (acceso.roles && !acceso.roles.includes(user.rol)) return false;
  if (acceso.permisos && !acceso.permisos.some((p) => user.permisos.includes(p))) return false;
  return true;
}

export type EstadoSesion = 'inicializando' | 'autenticado' | 'anonimo' | 'expirada' | 'error';

export type DecisionAcceso = 'esperar' | 'error' | 'caducada' | 'iniciar_sesion' | 'denegado' | 'permitido';

/** Qué hace una ruta protegida según el estado de la sesión. */
export function decidirAcceso(estado: EstadoSesion, user: AuthUser | null, acceso: Acceso): DecisionAcceso {
  if (estado === 'inicializando') return 'esperar';
  if (estado === 'error') return 'error';
  if (!user) return estado === 'expirada' ? 'caducada' : 'iniciar_sesion';
  return puedeAcceder(user, acceso) ? 'permitido' : 'denegado';
}
