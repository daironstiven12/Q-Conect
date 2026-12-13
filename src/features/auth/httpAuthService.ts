import { z } from 'zod';
import { HttpError, type HttpClient } from '../../services/api/httpClient.ts';
import type { SessionStore } from '../../services/api/sessionStore.ts';
import type { AuthService, RegistroDatos, RegistroResultado } from './AuthService.ts';
import { ROLES, authError, type AuthError, type AuthUser, type PerfilUpdate, type Rol } from './types.ts';

// Contratos de app/schemas/auth.py, app/schemas/user.py y app/schemas/admin/profile.py.
const tokenSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.literal('bearer'),
  expires_in: z.number().positive(),
});
const messageSchema = z.object({ message: z.string() });
const rolSchema = z.string().refine((value): value is Rol => (ROLES as readonly string[]).includes(value), 'Rol desconocido');
const meSchema = z.object({
  id: z.number().int(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  role: rolSchema,
  permissions: z.array(z.string()),
});
const registerSchema = meSchema.extend({ verification_email_sent: z.boolean() });
const profileSchema = z.object({
  id: z.number().int(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  email_verified: z.boolean(),
});

/** Nombres de campo del backend a los del formulario. */
const FIELD_NAMES: Record<string, string> = {
  first_name: 'nombre',
  last_name: 'apellido',
  email: 'correo',
  password: 'contraseña',
  new_password: 'contraseña',
  current_password: 'actual',
};

function toUser(me: z.infer<typeof meSchema>): AuthUser {
  return {
    id: String(me.id),
    nombre: me.first_name,
    apellido: me.last_name,
    correo: me.email,
    rol: me.role as Rol,
    habilitado: true,
    correoVerificado: null,
    permisos: me.permissions,
  };
}

function fieldErrorsFor(error: HttpError): Record<string, string[]> | undefined {
  if (!error.fieldErrors) return undefined;
  const result: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    (result[FIELD_NAMES[field] ?? field] ??= []).push(...messages);
  }
  return result;
}

/**
 * Traduce un error HTTP a un error de autenticación. `porEstado` da el código según el
 * estado HTTP de cada operación; el mensaje es el del backend cuando existe.
 */
function toAuthError(error: unknown, porEstado: Partial<Record<number, AuthError['code']>> = {}): AuthError {
  if (!(error instanceof HttpError)) return authError('Ocurrió un error inesperado.', 'desconocido');
  switch (error.code) {
    case 'red_no_disponible':
      return authError('No se pudo conectar con el servidor. Revisa tu conexión.', 'error_red');
    case 'tiempo_agotado':
      return authError('El servidor tardó demasiado en responder. Inténtalo de nuevo.', 'error_red');
    case 'demasiadas_solicitudes':
      return authError(error.message, 'demasiados_intentos');
    case 'error_servidor':
      return authError('El servidor no pudo completar la solicitud. Inténtalo más tarde.', 'desconocido');
    case 'respuesta_invalida':
    case 'respuesta_vacia':
      return authError('La respuesta del servidor no es la esperada.', 'desconocido');
    default:
      break;
  }
  const code = error.status !== null ? porEstado[error.status] : undefined;
  if (error.status === 422) return authError(error.message, 'validacion', fieldErrorsFor(error));
  return authError(error.message, code ?? 'desconocido');
}

export class HttpAuthService implements AuthService {
  private readonly http: HttpClient;
  private readonly session: SessionStore;

  constructor(http: HttpClient, session: SessionStore) {
    this.http = http;
    this.session = session;
  }

  async iniciarSesion(correo: string, contraseña: string): Promise<AuthUser> {
    let token: z.infer<typeof tokenSchema>;
    try {
      token = await this.http.request('POST', '/api/v1/auth/login', {
        schema: tokenSchema,
        body: { email: correo.trim(), password: contraseña },
        auth: false,
      });
    } catch (error) {
      throw toAuthError(error, { 401: 'credenciales_incorrectas', 403: 'cuenta_inactiva' });
    }
    this.session.save(token.access_token, token.expires_in);
    const user = await this.obtenerUsuario();
    if (!user) throw authError('No se pudo recuperar la cuenta tras iniciar sesión.', 'desconocido');
    return user;
  }

  async registrar({ nombre, apellido, correo, contraseña }: RegistroDatos): Promise<RegistroResultado> {
    try {
      const creada = await this.http.request('POST', '/api/v1/auth/register', {
        schema: registerSchema,
        body: { first_name: nombre.trim(), last_name: apellido.trim(), email: correo.trim(), password: contraseña },
        auth: false,
      });
      return { correo: creada.email, codigoEnviado: creada.verification_email_sent };
    } catch (error) {
      throw toAuthError(error, { 409: 'correo_duplicado' });
    }
  }

  cerrarSesion(): void {
    this.session.clear();
  }

  async obtenerUsuario(signal?: AbortSignal): Promise<AuthUser | null> {
    if (!this.session.token()) return null;
    try {
      return toUser(await this.http.get('/api/v1/auth/me', { schema: meSchema, signal }));
    } catch (error) {
      // 401: el cliente ya descartó la sesión. 403: cuenta desactivada después del login.
      if (error instanceof HttpError && error.status === 403) {
        this.session.expire();
        throw authError(error.message, 'cuenta_inactiva');
      }
      if (error instanceof HttpError && error.status === 401) return null;
      throw toAuthError(error);
    }
  }

  async verificarCorreo(token: string): Promise<void> {
    try {
      await this.http.send('POST', '/api/v1/auth/verify-email', { body: { token }, auth: false });
    } catch (error) {
      throw toAuthError(error, { 400: 'enlace_invalido' });
    }
  }

  async verificarCodigo(correo: string, codigo: string): Promise<void> {
    try {
      await this.http.send('POST', '/api/v1/auth/verify-email-code', { body: { email: correo.trim(), code: codigo }, auth: false });
    } catch (error) {
      throw toAuthError(error, { 400: 'codigo_invalido' });
    }
  }

  async reenviarVerificacion(correo: string): Promise<void> {
    try {
      await this.http.send('POST', '/api/v1/auth/resend-verification', { body: { email: correo.trim() }, auth: false });
    } catch (error) {
      // 503: Brevo rechazó el envío. El backend explica la causa sin detalles técnicos.
      if (error instanceof HttpError && error.status === 503) throw authError(error.message, 'envio_fallido');
      throw toAuthError(error);
    }
  }

  async solicitarRecuperacion(correo: string): Promise<void> {
    try {
      await this.http.send('POST', '/api/v1/auth/forgot-password', { body: { email: correo.trim() }, auth: false });
    } catch (error) {
      throw toAuthError(error);
    }
  }

  async restablecerContrasena(token: string, nuevaContraseña: string): Promise<void> {
    try {
      await this.http.request('POST', '/api/v1/auth/reset-password', {
        schema: messageSchema,
        body: { token, new_password: nuevaContraseña },
        auth: false,
      });
    } catch (error) {
      throw toAuthError(error, { 400: 'enlace_invalido' });
    }
  }

  async actualizarPerfil(datos: PerfilUpdate, actual: AuthUser): Promise<AuthUser> {
    try {
      const profile = await this.http.request('PATCH', '/api/v1/profile', {
        schema: profileSchema,
        body: { first_name: datos.nombre.trim(), last_name: datos.apellido.trim() },
      });
      return {
        ...actual,
        nombre: profile.first_name,
        apellido: profile.last_name,
        correo: profile.email,
        correoVerificado: profile.email_verified,
      };
    } catch (error) {
      throw toAuthError(error, { 401: 'sesion_vencida' });
    }
  }

  async cambiarContrasena(actual: string, nueva: string, confirmacion: string): Promise<void> {
    try {
      await this.http.request('POST', '/api/v1/profile/change-password', {
        schema: messageSchema,
        body: { current_password: actual, new_password: nueva, new_password_confirmation: confirmacion },
      });
    } catch (error) {
      throw toAuthError(error, { 400: 'contrasena_actual_incorrecta', 401: 'sesion_vencida' });
    }
    // Los tokens emitidos antes del cambio dejan de ser válidos.
    this.session.clear();
  }
}
