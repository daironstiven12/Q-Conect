import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { useAuth } from '../AuthProvider';
import { recuperacionSchema, type RecuperacionInput } from '../schemas';
import type { AuthError } from '../types';
import { AuthLayout } from '../components/AuthLayout';
import { AuthField } from '../components/AuthField';

const AVISO = 'Si la cuenta existe, enviamos un mensaje.';

export function OlvideContrasenaPage() {
  const { solicitarRecuperacion } = useAuth();
  const [listo, setListo] = useState(false); const [enviando, setEnviando] = useState(false); const [errorGeneral, setErrorGeneral] = useState('');
  const { register, handleSubmit, setError, formState: { errors } } = useForm<RecuperacionInput>();

  async function onSubmit(data: RecuperacionInput) {
    const parsed = recuperacionSchema.safeParse(data); if (!parsed.success) { setError('correo', { message: parsed.error.issues[0]?.message ?? 'Correo inválido.' }); return; }
    // La respuesta es la misma exista o no la cuenta; solo se informan fallos de red o de límite.
    setErrorGeneral(''); setEnviando(true);
    try { await solicitarRecuperacion(data.correo); setListo(true); }
    catch (err) { const e = err as AuthError; if (e.code === 'demasiados_intentos' || e.code === 'error_red') setErrorGeneral(e.message); else setListo(true); }
    finally { setEnviando(false); }
  }

  return (
    <AuthLayout
      variant="acceso"
      title="¿Olvidaste tu contraseña?"
      intro="Te enviaremos un enlace a tu correo electrónico para que puedas crear una nueva contraseña."
    >
      <DocumentTitle title="Olvidé mi contraseña" />
      {listo ? <div className="auth-alert auth-alert--info" role="status">{AVISO}</div> : (
        <form className="auth-form" noValidate onSubmit={handleSubmit(onSubmit)}>
          {errorGeneral && <div className="auth-alert auth-alert--error" role="alert">{errorGeneral}</div>}
          <AuthField label="Correo electrónico" icon={Mail} type="email" autoComplete="email" error={errors.correo?.message} {...register('correo')} />
          <button type="submit" className="auth-btn auth-btn--primary" disabled={enviando}>
            <span>{enviando ? 'Enviando…' : 'Enviar enlace de recuperación'}</span>
            <span className="auth-btn__icon" aria-hidden="true"><Send size={20} /></span>
          </button>
        </form>
      )}
      <Link className="auth-btn auth-btn--outline auth-btn--spaced" to="/iniciar-sesion">
        <ArrowLeft size={20} aria-hidden="true" /> Volver al inicio de sesión
      </Link>
    </AuthLayout>
  );
}
