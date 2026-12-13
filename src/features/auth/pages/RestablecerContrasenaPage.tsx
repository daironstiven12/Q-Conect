import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Check } from 'lucide-react';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { useAuth } from '../AuthProvider';
import { restablecerSchema, type RestablecerInput } from '../schemas';
import type { AuthError } from '../types';
import { AuthLayout } from '../components/AuthLayout';
import { PasswordField } from '../components/AuthField';

export function RestablecerContrasenaPage() {
  const { restablecerContrasena } = useAuth(); const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [enviando, setEnviando] = useState(false); const [errorGeneral, setErrorGeneral] = useState('');
  const { register, handleSubmit, setError, formState: { errors } } = useForm<RestablecerInput>();

  async function onSubmit(data: RestablecerInput) {
    setErrorGeneral('');
    const parsed = restablecerSchema.safeParse(data); if (!parsed.success) { const f=parsed.error.issues[0]; for (const i of parsed.error.issues) setError(i.path[0] as keyof RestablecerInput,{message:i.message}); void f; return; }
    setEnviando(true);
    try { await restablecerContrasena(token, data.contraseña); navigate('/iniciar-sesion', { replace: true, state: { aviso: 'Tu contraseña se actualizó. Inicia sesión con la nueva contraseña.' } }); }
    catch (err) {
      const e = err as AuthError;
      if (e.code === 'validacion' && e.fieldErrors?.contraseña) { setError('contraseña', { message: e.fieldErrors.contraseña[0] }); return; }
      setErrorGeneral(e.code === 'enlace_invalido' || e.code === 'demasiados_intentos' || e.code === 'error_red' ? e.message : 'No se pudo restablecer la contraseña. Inténtalo de nuevo.');
    } finally { setEnviando(false); }
  }

  return (
    <AuthLayout
      variant="acceso"
      title="Restablecer contraseña"
      intro="Crea una nueva contraseña para tu cuenta de Q-Conecta."
    >
      <DocumentTitle title="Restablecer contraseña" />
      {!token ? (
        <div className="auth-alert auth-alert--error" role="alert">
          El enlace está incompleto. Abre el enlace del correo o <Link className="auth-link" to="/olvide-contrasena">solicita uno nuevo</Link>.
        </div>
      ) : (
      <form className="auth-form" noValidate onSubmit={handleSubmit(onSubmit)}>
        {errorGeneral && <div className="auth-alert auth-alert--error" role="alert">{errorGeneral} <Link className="auth-link" to="/olvide-contrasena">Solicitar un enlace nuevo</Link></div>}
        <PasswordField label="Nueva contraseña" autoComplete="new-password" error={errors.contraseña?.message} {...register('contraseña')} />
        <PasswordField label="Confirmar contraseña" autoComplete="new-password" error={errors.confirmarContraseña?.message} {...register('confirmarContraseña')} />
        <button type="submit" className="auth-btn auth-btn--primary" disabled={enviando}>
          <span>{enviando ? 'Guardando…' : 'Guardar nueva contraseña'}</span>
          <span className="auth-btn__icon" aria-hidden="true"><Check size={22} /></span>
        </button>
      </form>
      )}
      <Link className="auth-btn auth-btn--outline auth-btn--spaced" to="/iniciar-sesion">
        <ArrowLeft size={20} aria-hidden="true" /> Volver al inicio de sesión
      </Link>
    </AuthLayout>
  );
}
