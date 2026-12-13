import type { AuthUser, PerfilUpdate } from './types';

export interface RegistroDatos { nombre: string; apellido: string; correo: string; contraseña: string; }

/** Cuenta creada: el correo normalizado y si Brevo aceptó el código de verificación. */
export interface RegistroResultado { correo: string; codigoEnviado: boolean; }

/** Operaciones de cuentas que consumen las pantallas; la implementación real es HttpAuthService. */
export interface AuthService {
  /** Inicia la sesión y devuelve el usuario autenticado. */
  iniciarSesion(correo: string, contraseña: string): Promise<AuthUser>;
  registrar(datos: RegistroDatos): Promise<RegistroResultado>;
  /** Cierre local: el backend no tiene endpoint de cierre y el token vence solo. */
  cerrarSesion(): void;
  /** Usuario de la sesión guardada, o null si no hay sesión vigente. */
  obtenerUsuario(signal?: AbortSignal): Promise<AuthUser | null>;
  /** Enlace de verificación de los correos enviados antes del cambio a código. */
  verificarCorreo(token: string): Promise<void>;
  /** Código de seis dígitos; solo el backend lo valida. */
  verificarCodigo(correo: string, codigo: string): Promise<void>;
  /** Envía un código nuevo, que invalida el anterior. */
  reenviarVerificacion(correo: string): Promise<void>;
  solicitarRecuperacion(correo: string): Promise<void>;
  restablecerContrasena(token: string, nuevaContraseña: string): Promise<void>;
  actualizarPerfil(datos: PerfilUpdate, actual: AuthUser): Promise<AuthUser>;
  /** El backend invalida todos los tokens al cambiarla: la sesión termina. */
  cambiarContrasena(actual: string, nueva: string, confirmacion: string): Promise<void>;
}
