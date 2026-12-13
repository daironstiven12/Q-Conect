import { ACCESOS, puedeAcceder, type Acceso } from '../features/auth/access';
import type { AuthUser } from '../features/auth/types';

export interface RoleLink { to: string; label: string; acceso?: Acceso; }

export const publicLinks: readonly RoleLink[] = [
  { to: '/', label: 'Inicio' }, { to: '/destinos', label: 'Destinos' }, { to: '/mapa-turistico', label: 'Mapa' }, { to: '/rutas', label: 'Rutas' },
];
export const adminLinks: readonly RoleLink[] = [
  { to: '/admin/gestion-conectividad', label: 'Gestión de información turística', acceso: ACCESOS.gestionConectividad },
  { to: '/admin/gestion-conectividad/destinos', label: 'Destinos', acceso: ACCESOS.gestorDestinos },
  { to: '/admin/gestion-conectividad/conexiones', label: 'Conexiones', acceso: ACCESOS.gestorConexiones },
  { to: '/admin/gestion-conectividad/verificaciones', label: 'Verificaciones', acceso: ACCESOS.gestorVerificaciones },
];
export const superLinks: readonly RoleLink[] = [
  ...adminLinks,
  { to: '/panel/superadmin', label: 'Superadministrador', acceso: ACCESOS.usuarios },
  { to: '/panel/superadmin/usuarios', label: 'Usuarios', acceso: ACCESOS.usuarios },
  { to: '/panel/superadmin/roles', label: 'Roles y permisos', acceso: ACCESOS.roles },
  { to: '/panel/superadmin/catalogos', label: 'Catálogos', acceso: ACCESOS.catalogos },
  { to: '/panel/superadmin/auditoria', label: 'Auditoría', acceso: ACCESOS.auditoria },
];

/** Enlaces de administración que el usuario puede abrir según su rol y permisos reales. */
export function linksForUser(user: Pick<AuthUser, 'rol' | 'permisos'> | null): readonly RoleLink[] {
  if (!user || user.rol === 'usuario') return publicLinks;
  return superLinks.filter((l) => !l.acceso || puedeAcceder(user, l.acceso));
}
