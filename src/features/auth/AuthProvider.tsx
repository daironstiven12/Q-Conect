import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { apiClient } from '../../services/api/apiClient';
import { EXPIRY_MARGIN_MS, sessionStore } from '../../services/api/sessionStore';
import type { AuthService, RegistroDatos, RegistroResultado } from './AuthService';
import type { EstadoSesion } from './access';
import { HttpAuthService } from './httpAuthService';
import type { AuthError, AuthUser, PerfilUpdate, Rol } from './types';

interface AuthContextValue {
  user: AuthUser | null;
  rol: Rol | null;
  estado: EstadoSesion;
  /** Mensaje del último fallo al recuperar la sesión (estado 'error'). */
  error: string;
  /** Compatibilidad: true mientras se comprueba la sesión guardada. */
  cargando: boolean;
  /** True tras vencer el token o recibir un 401, hasta mostrar el aviso o iniciar sesión. */
  sesionExpirada: boolean;
  confirmarAvisoExpiracion: () => void;
  reintentar: () => void;
  iniciarSesion: (correo: string, contraseña: string) => Promise<AuthUser>;
  registrar: (datos: RegistroDatos) => Promise<RegistroResultado>;
  cerrarSesion: () => Promise<void>;
  verificarCorreo: (token: string) => Promise<void>;
  verificarCodigo: (correo: string, codigo: string) => Promise<void>;
  solicitarRecuperacion: (correo: string) => Promise<void>;
  restablecerContrasena: (token: string, nuevaContraseña: string) => Promise<void>;
  reenviarVerificacion: (correo: string) => Promise<void>;
  actualizarPerfil: (datos: PerfilUpdate) => Promise<void>;
  cambiarContrasena: (actual: string, nueva: string, confirmacion: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const service: AuthService = new HttpAuthService(apiClient, sessionStore);

/** Estado de la sesión y, en 'autenticado', su usuario. */
type Sesion = { estado: EstadoSesion; user: AuthUser | null; error: string };

function inicial(): Sesion {
  const guardada = sessionStore.peek() !== null;
  const vigente = sessionStore.token() !== null;
  return { estado: vigente ? 'inicializando' : guardada ? 'expirada' : 'anonimo', user: null, error: '' };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion>(inicial);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Recupera el usuario de la sesión guardada (recarga de página o reintento).
  const comprobar = sesion.estado === 'inicializando';
  useEffect(() => {
    if (!comprobar) return;
    const controller = new AbortController();
    // Se difiere para que el doble montaje de StrictMode no envíe dos GET /auth/me.
    const timer = window.setTimeout(() => {
      service
        .obtenerUsuario(controller.signal)
        .then((user) => {
          if (controller.signal.aborted) return;
          setSesion((prev) =>
            prev.estado === 'expirada' ? prev : { estado: user ? 'autenticado' : 'anonimo', user, error: '' },
          );
        })
        .catch((err: AuthError) => {
          if (controller.signal.aborted) return;
          setSesion(
            err.code === 'cuenta_inactiva'
              ? { estado: 'anonimo', user: null, error: '' }
              : { estado: 'error', user: null, error: err.message },
          );
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [comprobar]);

  // Un único aviso por sesión vencida, aunque lleguen varios 401 a la vez.
  useEffect(
    () =>
      sessionStore.subscribe((reason) => {
        // El cierre voluntario lo gestiona salir(); aquí solo el vencimiento o un 401.
        if (reason === 'expirada') setSesion({ estado: 'expirada', user: null, error: '' });
      }),
    [],
  );

  // Descarta la sesión cuando vence el token, aunque la pestaña esté inactiva.
  const autenticado = sesion.estado === 'autenticado';
  useEffect(() => {
    if (!autenticado) return;
    const guardada = sessionStore.peek();
    if (!guardada) return;
    const restante = Math.max(0, guardada.expiresAt - EXPIRY_MARGIN_MS - Date.now());
    const timer = window.setTimeout(() => sessionStore.expire(guardada.token), restante);
    return () => window.clearTimeout(timer);
  }, [autenticado]);

  const confirmarAvisoExpiracion = useCallback(
    () => setSesion((prev) => (prev.estado === 'expirada' ? { ...prev, estado: 'anonimo' } : prev)),
    [],
  );
  const reintentar = useCallback(() => {
    setSesion((prev) => (prev.estado === 'error' ? { estado: 'inicializando', user: null, error: '' } : prev));
  }, []);
  const iniciarSesion = useCallback(async (correo: string, contraseña: string) => {
    const user = await service.iniciarSesion(correo, contraseña);
    setSesion({ estado: 'autenticado', user, error: '' });
    return user;
  }, []);
  const registrar = useCallback((datos: RegistroDatos) => service.registrar(datos), []);
  // Cierre voluntario: primero se navega al destino y después se borra el usuario, para que
  // la ruta protegida que se abandona no envíe al inicio de sesión.
  const salir = useCallback((hacia: string, aviso?: string) => {
    if (pathname !== hacia) navigate(hacia, { replace: true, state: aviso ? { aviso } : undefined });
    setSesion({ estado: 'anonimo', user: null, error: '' });
  }, [pathname, navigate]);
  const cerrarSesion = useCallback(async () => {
    service.cerrarSesion();
    salir('/');
  }, [salir]);
  const verificarCorreo = useCallback((token: string) => service.verificarCorreo(token), []);
  const verificarCodigo = useCallback((correo: string, codigo: string) => service.verificarCodigo(correo, codigo), []);
  const solicitarRecuperacion = useCallback((correo: string) => service.solicitarRecuperacion(correo), []);
  const restablecerContrasena = useCallback((token: string, nueva: string) => service.restablecerContrasena(token, nueva), []);
  const reenviarVerificacion = useCallback((correo: string) => service.reenviarVerificacion(correo), []);
  const user = sesion.user;
  const actualizarPerfil = useCallback(async (datos: PerfilUpdate) => {
    if (!user) return;
    const actualizado = await service.actualizarPerfil(datos, user);
    setSesion((prev) => (prev.estado === 'autenticado' ? { ...prev, user: actualizado } : prev));
  }, [user]);
  // El backend invalida el token al cambiar la contraseña: se vuelve a iniciar sesión.
  const cambiarContrasena = useCallback(async (actual: string, nueva: string, confirmacion: string) => {
    await service.cambiarContrasena(actual, nueva, confirmacion);
    salir('/iniciar-sesion', 'Tu contraseña se actualizó. Inicia sesión de nuevo con la nueva contraseña.');
  }, [salir]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    rol: user?.rol ?? null,
    estado: sesion.estado,
    error: sesion.error,
    cargando: sesion.estado === 'inicializando',
    sesionExpirada: sesion.estado === 'expirada',
    confirmarAvisoExpiracion, reintentar, iniciarSesion, registrar, cerrarSesion, verificarCorreo, verificarCodigo,
    solicitarRecuperacion, restablecerContrasena, reenviarVerificacion, actualizarPerfil, cambiarContrasena,
  }), [user, sesion.estado, sesion.error, confirmarAvisoExpiracion, reintentar, iniciarSesion, registrar, cerrarSesion, verificarCorreo, verificarCodigo, solicitarRecuperacion, restablecerContrasena, reenviarVerificacion, actualizarPerfil, cambiarContrasena]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue { const ctx = useContext(AuthContext); if (!ctx) throw new Error('useAuth dentro de AuthProvider'); return ctx; }
