import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { ArrowRight, Mail, UserPlus } from 'lucide-react';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { useAuth } from '../AuthProvider';
import { rutaInternaSegura } from '../redirect';
import { loginSchema, type LoginInput } from '../schemas';
import type { AuthError } from '../types';
import { AuthDivider, AuthLayout } from '../components/AuthLayout';
import { AuthField, PasswordField } from '../components/AuthField';

const MAX_ATTEMPTS = 5; const WAIT_MS = 30_000;

export function IniciarSesionPage() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate(); const location = useLocation();
  const aviso = avisoDe(location.state);
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  
  const [bloqueadoHasta, setBloqueadoHasta] = useState(0);
  const [intentosCount, setIntentosCount] = useState(0);

  const { register, handleSubmit, setError, setFocus, formState: { errors } } = useForm<LoginInput>();
  const bloqueado = bloqueadoHasta > 0;

  async function onSubmit(data: LoginInput) {
    setErrorGeneral('');
    if (bloqueado) { setErrorGeneral('Demasiados intentos. Espera 30 segundos.'); return; }
    const parsed = loginSchema.safeParse(data);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      for (const issue of parsed.error.issues) { const name = issue.path[0] as keyof LoginInput; setError(name, { message: issue.message }); }
      if (first) setFocus((first.path[0] as keyof LoginInput) ?? 'correo'); return;
    }
    setEnviando(true);
    try {
      const u = await iniciarSesion(data.correo, data.contraseña);
      const from = rutaInternaSegura((location.state as { from?: unknown } | null)?.from);
      // role-based: usuario -> inicio; gestor -> gestión oficial; superadmin -> /panel/superadmin
      const destinoPorRol = u?.rol === 'superadministrador' ? '/panel/superadmin' : u?.rol === 'gestor_conectividad' ? '/admin/gestion-conectividad' : '/';
      const destino = from ?? destinoPorRol;
      navigate(destino, { replace: true });
    } catch (err) {
      const e = err as AuthError;
      setIntentosCount((n) => { const next = n + 1; if (next >= MAX_ATTEMPTS) { setBloqueadoHasta(1); window.setTimeout(() => setBloqueadoHasta(0), WAIT_MS); } return next; });
      setErrorGeneral(msgFor(e));
    } finally { setEnviando(false); }
  }

  return (
    <AuthLayout
      variant="acceso"
      title="Iniciar sesión"
      intro="Accede a tu cuenta para gestionar, conectar y promover el turismo del Chocó."
    >
      <DocumentTitle title="Iniciar sesión" />
      <form className="auth-form" noValidate onSubmit={handleSubmit(onSubmit)}>
        {aviso && !errorGeneral && <div className="auth-alert auth-alert--info" role="status">{aviso}</div>}
        {errorGeneral && <div className="auth-alert auth-alert--error" role="alert">{errorGeneral}</div>}
        {bloqueado && <div className="auth-alert auth-alert--error" role="alert">Demasiados intentos. Espera 30 segundos. ({intentosCount})</div>}

        <AuthField label="Correo electrónico" icon={Mail} type="email" autoComplete="email" error={errors.correo?.message} {...register('correo')} />
        <PasswordField label="Contraseña" autoComplete="current-password" error={errors.contraseña?.message} {...register('contraseña')} />

        <div className="auth-form__aside">
          <Link className="auth-link" to="/olvide-contrasena">¿Olvidaste tu contraseña?</Link>
        </div>
        <button type="submit" className="auth-btn auth-btn--primary" disabled={enviando || bloqueado}>
          <span>{enviando ? 'Entrando…' : 'Iniciar sesión'}</span>
          <span className="auth-btn__icon auth-btn__icon--round" aria-hidden="true"><ArrowRight size={20} /></span>
        </button>
      </form>

      <AuthDivider>¿No tienes una cuenta?</AuthDivider>
      <Link className="auth-btn auth-btn--outline" to="/registro">
        <UserPlus size={20} aria-hidden="true" /> Regístrate en Q-Conecta
      </Link>
    </AuthLayout>
  );
}

function msgFor(e: AuthError): string {
  switch (e.code) {
    case 'credenciales_incorrectas': return 'Correo electrónico o contraseña incorrectos.';
    case 'cuenta_inactiva': return 'Tu cuenta está inactiva. Comunícate con el administrador de Q-Conecta.';
    case 'demasiados_intentos':
    case 'error_red': return e.message;
    case 'validacion': return 'Revisa el correo y la contraseña.';
    default: return 'No se pudo iniciar sesión. Inténtalo de nuevo.';
  }
}

/** Aviso que otra pantalla deja al redirigir aquí (p. ej. tras restablecer la contraseña). */
function avisoDe(state: unknown): string {
  return state && typeof state === 'object' && 'aviso' in state && typeof state.aviso === 'string' ? state.aviso : '';
}
