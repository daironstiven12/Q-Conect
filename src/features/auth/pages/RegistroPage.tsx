import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { ArrowRight, Mail, User } from 'lucide-react';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { useAuth } from '../AuthProvider';
import { registroSchema, type RegistroInput } from '../schemas';
import type { AuthError } from '../types';
import { AuthDivider, AuthLayout } from '../components/AuthLayout';
import { AuthField, PasswordField } from '../components/AuthField';
import { VerificacionCorreoModal } from '../components/VerificacionCorreo';
import { borrarPendiente, guardarPendiente, leerPendiente, pendienteTrasEnvio, type VerificacionPendiente } from '../verificacionPendiente';

// El backend valida con Pydantic y responde en inglés; se muestra un mensaje por campo.
const MENSAJES_SERVIDOR = {
  nombre: 'El servidor no aceptó el nombre (de 1 a 100 caracteres).',
  apellido: 'El servidor no aceptó el apellido (de 1 a 100 caracteres).',
  correo: 'El servidor no aceptó este correo electrónico. Usa una dirección real.',
  contraseña: 'La contraseña debe tener entre 8 y 128 caracteres.',
} as const;

export function RegistroPage() {
  const { registrar } = useAuth();
  const [enviando, setEnviando] = useState(false); const [errorGeneral, setErrorGeneral] = useState('');
  // Verificación en curso: el modal se abre sobre el formulario y puede retomarse tras cerrarlo.
  const [pendiente, setPendiente] = useState<VerificacionPendiente | null>(() => leerPendiente());
  const [modalAbierto, setModalAbierto] = useState(false);
  const [aviso, setAviso] = useState('');
  const { register, handleSubmit, setError, setFocus, formState: { errors } } = useForm<RegistroInput>();

  async function onSubmit(data: RegistroInput) {
    setErrorGeneral('');
    const parsed = registroSchema.safeParse(data);
    if (!parsed.success) { const first = parsed.error.issues[0]; for (const i of parsed.error.issues) setError(i.path[0] as keyof RegistroInput, { message: i.message }); if (first) setFocus((first.path[0] as keyof RegistroInput) ?? 'nombre'); return; }
    if (enviando) return;
    setEnviando(true); setAviso('');
    try {
      const creada = await registrar({ nombre: data.nombre, apellido: data.apellido, correo: data.correo, contraseña: data.contraseña });
      const nueva = pendienteTrasEnvio(creada.correo, creada.codigoEnviado);
      guardarPendiente(nueva); setPendiente(nueva); setModalAbierto(true);
    }
    catch (err) {
      const e = err as AuthError;
      if (e.code === 'correo_duplicado') { setError('correo', { message: 'Ya existe una cuenta registrada con este correo electrónico.' }); setFocus('correo'); return; }
      if (e.code === 'validacion' && e.fieldErrors) {
        let mapped = false;
        for (const campo of Object.keys(e.fieldErrors)) {
          if (campo === 'nombre' || campo === 'apellido' || campo === 'correo' || campo === 'contraseña') { setError(campo, { message: MENSAJES_SERVIDOR[campo] }); mapped = true; }
        }
        if (mapped) return;
      }
      setErrorGeneral(e.code === 'demasiados_intentos' || e.code === 'error_red' ? e.message : 'No se pudo crear la cuenta. Inténtalo de nuevo.');
    } finally { setEnviando(false); }
  }

  function corregirCorreo() {
    borrarPendiente(); setPendiente(null); setModalAbierto(false);
    setAviso('Escribe el correo correcto y vuelve a crear la cuenta. La cuenta con el correo anterior quedará sin activar.');
    window.setTimeout(() => setFocus('correo'), 0);
  }

  return (
    <AuthLayout
      variant="registro"
      wide
      title="Crear cuenta"
      intro="Regístrate para explorar y conectar con el turismo del Chocó."
    >
      <DocumentTitle title="Registro" />
      <form className="auth-form" noValidate onSubmit={handleSubmit(onSubmit)}>
        {errorGeneral && <div className="auth-alert auth-alert--error" role="alert">{errorGeneral}</div>}
        {aviso && <div className="auth-alert auth-alert--info" role="status">{aviso}</div>}
        {pendiente && !modalAbierto && (
          <div className="auth-alert auth-alert--info" role="status">
            Tienes una verificación pendiente para <strong>{pendiente.correo}</strong>.{' '}
            <button type="button" className="vc-link" onClick={() => setModalAbierto(true)}>Continuar verificación</button>
          </div>
        )}

        <div className="auth-form__row">
          <AuthField label="Nombres" icon={User} autoComplete="given-name" error={errors.nombre?.message} {...register('nombre')} />
          <AuthField label="Apellidos" icon={User} autoComplete="family-name" error={errors.apellido?.message} {...register('apellido')} />
        </div>
        <AuthField label="Correo electrónico" icon={Mail} type="email" autoComplete="email" error={errors.correo?.message} {...register('correo')} />
        <div className="auth-form__row">
          <PasswordField label="Contraseña" autoComplete="new-password" error={errors.contraseña?.message} {...register('contraseña')} />
          <PasswordField label="Confirmar contraseña" autoComplete="new-password" error={errors.confirmarContraseña?.message} {...register('confirmarContraseña')} />
        </div>

        <button type="submit" className="auth-btn auth-btn--primary" disabled={enviando}>
          <span>{enviando ? 'Creando…' : 'Crear cuenta'}</span>
          <span className="auth-btn__icon" aria-hidden="true"><ArrowRight size={22} /></span>
        </button>
      </form>

      <AuthDivider>
        ¿Ya tienes una cuenta? <Link className="auth-link auth-link--strong" to="/iniciar-sesion">Inicia sesión</Link>
      </AuthDivider>

      {modalAbierto && pendiente && (
        <VerificacionCorreoModal
          correo={pendiente.correo}
          enviadoEn={pendiente.enviadoEn}
          onCorregirCorreo={corregirCorreo}
          onCerrar={() => { setModalAbierto(false); setPendiente(leerPendiente()); }}
        />
      )}
    </AuthLayout>
  );
}
