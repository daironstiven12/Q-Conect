import type { AuthSession, AuthUser, PerfilUpdate, Rol } from './types';
import { authError } from './types';

const SESSION_KEY = 'qc-session-token'; // session token only; NEVER passwords
const TOKEN_TEST = 'token-de-prueba-restablecer'; // simulated test token in URL
/**
 * Simulación anterior de cuentas, sin uso en la aplicación desde la integración con el
 * backend (HttpAuthService). Se conserva como referencia; no implementa AuthService.
 */
/** Last valid user activity (ms epoch). Expiry is measured from here, not from login. */
const ACTIVITY_KEY = 'qc-session-last-activity';
const LEGACY_STARTED_KEY = 'qc-session-started'; // previous login-time mark; read once for migration, then removed
export const INACTIVIDAD_MAX_MS = 30 * 60 * 1000;

// Simulated in-memory test password for MOCK accounts only (never real secrets, never logged).
const MOCK_PASSWORD = 'QConecta123';
const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

let users: AuthUser[] = [
  { id: 'u1', nombre: 'Ana', apellido: 'Pérez', correo: 'usuario@q-conecta.test', rol: 'usuario', habilitado: true, correoVerificado: true, permisos: [] },
  { id: 'u2', nombre: 'Carlos', apellido: 'Gómez', correo: 'gestor@q-conecta.test', rol: 'gestor_conectividad', habilitado: true, correoVerificado: true, permisos: ['nodes.view','nodes.manage','nodes.archive','connections.view','connections.manage','connections.archive','sources.view','sources.manage','verifications.view','verifications.manage','profile.edit','audit.read','system.manage','roles.manage','permissions.manage'] },
  { id: 'u3', nombre: 'Laura', apellido: 'Ríos', correo: 'superadministrador@q-conecta.test', rol: 'superadministrador', habilitado: true, correoVerificado: true, permisos: ['nodes.view','nodes.manage','nodes.archive','connections.view','connections.manage','connections.archive','sources.view','sources.manage','verifications.view','verifications.manage','profile.edit','users.manage','roles.manage','permissions.manage','system.manage','audit.read'] },
  { id: 'u4', nombre: 'Pedro', apellido: 'Díaz', correo: 'inactivo@q-conecta.test', rol: 'usuario', habilitado: false, correoVerificado: true, permisos: [] },
  { id: 'u5', nombre: 'Marta', apellido: 'López', correo: 'sin-verificar@q-conecta.test', rol: 'usuario', habilitado: true, correoVerificado: false, permisos: [] },
];
let currentUserId: string | null = null;
/**
 * Remembers (in memory, this page load only) that the session was discarded for inactivity, so a repeated
 * obtenerSesion() — e.g. React StrictMode re-running the mount effect — still reports it. Reset on login/logout.
 */
let expiradaPorInactividad = false;

// tiny audit hook for Fase 2 (mock)
const audit: Array<{ accion: string; entidad: string; registroId: string; fechaEvento: string }> = [];
function logAudit(accion: string, registroId: string) { audit.push({ accion, entidad: 'usuario', registroId, fechaEvento: new Date().toISOString() }); }

function persistToken(token: string | null) {
  try { if (token) window.localStorage.setItem(SESSION_KEY, token); else window.localStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
}
function readToken(): string | null { try { return window.localStorage.getItem(SESSION_KEY); } catch { return null; } }
function writeActivity(at: number) { try { window.localStorage.setItem(ACTIVITY_KEY, String(at)); window.localStorage.removeItem(LEGACY_STARTED_KEY); } catch { /* noop */ } }
function readActivity(): number {
  try { return Number(window.localStorage.getItem(ACTIVITY_KEY) || window.localStorage.getItem(LEGACY_STARTED_KEY) || '0'); } catch { return 0; }
}
/** Removes token and activity marks (logout or expiry). */
function clearSession() {
  currentUserId = null; persistToken(null);
  try { window.localStorage.removeItem(ACTIVITY_KEY); window.localStorage.removeItem(LEGACY_STARTED_KEY); } catch { /* noop */ }
}
/** A token without a readable activity mark counts as expired (cannot prove recent activity). */
function inactividadVencida(now = Date.now()): boolean { const last = readActivity(); return !last || now - last > INACTIVIDAD_MAX_MS; }

export class MockAuthService {
  async iniciarSesion(correo: string, contraseña: string): Promise<AuthSession> {
    await delay();
    const user = users.find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase());
    // never reveal whether an email exists; wrong credentials == nonexistent
    if (!user || contraseña !== MOCK_PASSWORD) throw authError('Credenciales incorrectas.', 'credenciales_incorrectas');
    if (!user.habilitado) throw authError('Tu cuenta está inactiva.', 'cuenta_inactiva');
    if (!user.correoVerificado) throw authError('Verifica tu correo para entrar.', 'desconocido');
    writeActivity(Date.now());
    const session: AuthSession = { token: `mock-token-${user.id}`, userId: user.id };
    currentUserId = user.id; expiradaPorInactividad = false; persistToken(session.token); logAudit('iniciar_sesion', user.id);
    return session;
  }

  async registrar(datos: { nombre: string; apellido: string; correo: string; contraseña: string }): Promise<AuthUser> {
    await delay();
    // never reveal whether email already exists
    const exists = users.some((u) => u.correo.toLowerCase() === datos.correo.trim().toLowerCase());
    if (exists) return { id: 'pendiente', nombre: datos.nombre, apellido: datos.apellido, correo: datos.correo, rol: 'usuario', habilitado: true, correoVerificado: false, permisos: [] };
    const user: AuthUser = { id: `u${users.length + 1}`, nombre: datos.nombre, apellido: datos.apellido, correo: datos.correo.trim(), rol: 'usuario', habilitado: true, correoVerificado: false, permisos: [] };
    users = [...users, user]; logAudit('registrar', user.id); return user;
  }

  async cerrarSesion(): Promise<void> { await delay(150); if (currentUserId) logAudit('cerrar_sesion', currentUserId); clearSession(); expiradaPorInactividad = false; }

  async solicitarRecuperacion(): Promise<void> { await delay(); /* same message regardless */ }

  async restablecerContrasena(token: string): Promise<void> { await delay(); if (token !== TOKEN_TEST && !token) throw authError('Enlace no válido.'); }

  async reenviarVerificacion(): Promise<void> { await delay(); }

  async obtenerSesion(): Promise<{ user: AuthUser | null; session: AuthSession | null; expirada?: boolean }> {
    await delay(120);
    const token = readToken();
    if (!token) return { user: null, session: null, expirada: expiradaPorInactividad };
    // inactivity expiry: 30 min since the last recorded activity (loading the page is not activity)
    if (inactividadVencida()) { clearSession(); expiradaPorInactividad = true; return { user: null, session: null, expirada: true }; }
    // restore current user from token across reloads (token only; no passwords)
    const tokenUserId = token.replace(/^mock-token-/, '');
    currentUserId = currentUserId ?? tokenUserId;
    const user = users.find((u) => u.id === currentUserId) ?? null;
    if (!user) { clearSession(); return { user: null, session: null }; }
    return { user, session: { token, userId: user.id } };
  }

  async actualizarPerfil(datos: PerfilUpdate): Promise<AuthUser> {
    await delay(); if (!currentUserId) throw authError('Sesión vencida.', 'sesion_vencida');
    users = users.map((u) => (u.id === currentUserId ? { ...u, nombre: datos.nombre, apellido: datos.apellido } : u));
    const user = users.find((u) => u.id === currentUserId)!; logAudit('actualizar_perfil', user.id); return user;
  }

  async cambiarContrasena(actual: string): Promise<void> { await delay(); if (actual !== MOCK_PASSWORD) throw authError('Contraseña actual incorrecta.', 'credenciales_incorrectas'); }

  registrarActividad(at = Date.now()): void { if (readToken()) writeActivity(at); }

  comprobarInactividad(): boolean {
    if (!readToken()) return false;
    if (!inactividadVencida()) return false;
    clearSession(); expiradaPorInactividad = true; return true;
  }

  /** expose test token for restablecer-contrasena in the simulation */
  get tokenDePrueba(): string { return TOKEN_TEST; }
}

export type { Rol };
/** DEV/test helper: pretends the last activity happened `minutos` ago (default 31) without waiting. */
export function __simularCaducidad(minutos = 31): void { try { window.localStorage.setItem(ACTIVITY_KEY, String(Date.now() - minutos * 60 * 1000)); } catch { /* noop */ } }
