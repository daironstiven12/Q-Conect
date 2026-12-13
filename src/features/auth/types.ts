export type Rol = 'usuario' | 'gestor_conectividad' | 'superadministrador';

export const ROLES: readonly Rol[] = ['usuario', 'gestor_conectividad', 'superadministrador'];

export const ROL_LABELS: Record<Rol, string> = { usuario: 'Usuario', gestor_conectividad: 'Gestor de conectividad', superadministrador: 'Superadministrador' };

/** Códigos de permiso definidos por el backend (app/core/access_control.py, PermissionCode). */
export const PERMISOS = [
  'destinations.read',
  'connections.read',
  'profile.manage',
  'nodes.create',
  'nodes.update',
  'nodes.delete',
  'destinations.create',
  'destinations.update',
  'destinations.delete',
  'connections.create',
  'connections.update',
  'connections.delete',
  'media.manage',
  'sources.manage',
  'verifications.manage',
  'users.read',
  'users.create',
  'users.update',
  'users.deactivate',
  'roles.manage',
  'permissions.manage',
  'system.manage',
  'audit.read',
] as const;

export type Permiso = (typeof PERMISOS)[number];

export type AuthStatus =
  | 'credenciales_incorrectas'
  | 'cuenta_inactiva'
  | 'correo_duplicado'
  | 'enlace_invalido'
  | 'codigo_invalido'
  | 'envio_fallido'
  | 'contrasena_actual_incorrecta'
  | 'demasiados_intentos'
  | 'sesion_vencida'
  | 'error_red';

export interface AuthUser {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  rol: Rol;
  /** El backend solo entrega cuentas activas a una sesión válida. */
  habilitado: boolean;
  /** null: GET /auth/me no informa el estado; GET /profile sí. */
  correoVerificado: boolean | null;
  /** Permisos reales del rol, tal como los entrega el backend. */
  permisos: string[];
}

/** Datos de la sesión simulada de mockAuthService. La sesión real vive en sessionStore. */
export interface AuthSession {
  token: string;
  userId: string;
}

export interface PerfilUpdate { nombre: string; apellido: string; }

export interface AuthError extends Error {
  code?: AuthStatus | 'validacion' | 'desconocido';
  /** Errores por campo del formulario, ya traducidos a los nombres de la interfaz. */
  fieldErrors?: Record<string, string[]>;
}

export function authError(message: string, code?: AuthError['code'], fieldErrors?: Record<string, string[]>): AuthError {
  const e = new Error(message) as AuthError; e.code = code; e.fieldErrors = fieldErrors; return e;
}
