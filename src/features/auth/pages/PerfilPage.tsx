import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageLayout } from '../../pages/PageLayout';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { useAuth } from '../AuthProvider';
import type { AuthError } from '../types';
import { perfilSchema, cambiarContrasenaSchema, type PerfilInput, type CambiarContrasenaInput } from '../schemas';

export function PerfilPage() {
  const { user, actualizarPerfil, cambiarContrasena, cerrarSesion } = useAuth();
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [enviando, setEnviando] = useState(false);

  const perfil = useForm<PerfilInput>({ values: { nombre: user?.nombre ?? '', apellido: user?.apellido ?? '' } });
  const pwd = useForm<CambiarContrasenaInput>();

  async function onPerfil(data: PerfilInput) { setMsg(''); setErr(''); const p=perfilSchema.safeParse(data); if(!p.success){for(const i of p.error.issues) perfil.setError(i.path[0] as keyof PerfilInput,{message:i.message}); return;} setEnviando(true); try { await actualizarPerfil(data); setMsg('Perfil actualizado.'); } catch (e) { setErr((e as AuthError).message || 'No se pudo actualizar.'); } finally { setEnviando(false); } }
  async function onPwd(data: CambiarContrasenaInput) { setMsg(''); setErr(''); const p=cambiarContrasenaSchema.safeParse(data); if(!p.success){for(const i of p.error.issues) pwd.setError(i.path[0] as keyof CambiarContrasenaInput,{message:i.message}); return;} setEnviando(true); try { await cambiarContrasena(data.actual, data.nueva, data.confirmar); } catch (e) { const ae = e as AuthError; if (ae.code === 'contrasena_actual_incorrecta') pwd.setError('actual', { message: ae.message }); else if (ae.code === 'validacion' && ae.fieldErrors?.contraseña) pwd.setError('nueva', { message: ae.fieldErrors.contraseña[0] }); else setErr(ae.message || 'No se pudo cambiar la contraseña.'); } finally { setEnviando(false); } }
  async function salir() { await cerrarSesion(); }

  return (
    <PageLayout title="Perfil">
      <DocumentTitle title="Perfil" />
      <div className="container qc-auth">
        {msg && <div className="qc-alert qc-alert--info" role="status">{msg}</div>}
        {err && <div className="qc-alert qc-alert--error" role="alert">{err}</div>}

        <h2>Datos</h2>
        <form className="qc-form" noValidate onSubmit={perfil.handleSubmit(onPerfil)}>
          <label className="qc-field"><span>Nombre</span><input autoComplete="given-name" {...perfil.register('nombre')} />{perfil.formState.errors.nombre && <span className="qc-err">{perfil.formState.errors.nombre.message}</span>}</label>
          <label className="qc-field"><span>Apellido</span><input autoComplete="family-name" {...perfil.register('apellido')} />{perfil.formState.errors.apellido && <span className="qc-err">{perfil.formState.errors.apellido.message}</span>}</label>
          <button type="submit" className="btn qc-btn-primary" disabled={enviando}>Guardar</button>
        </form>

        <h2>Cambiar contraseña</h2>
        <form className="qc-form" noValidate onSubmit={pwd.handleSubmit(onPwd)}>
          <label className="qc-field"><span>Contraseña actual</span><input type="password" autoComplete="current-password" {...pwd.register('actual')} />{pwd.formState.errors.actual && <span className="qc-err">{pwd.formState.errors.actual.message}</span>}</label>
          <label className="qc-field"><span>Nueva contraseña</span><input type="password" autoComplete="new-password" {...pwd.register('nueva')} />{pwd.formState.errors.nueva && <span className="qc-err">{pwd.formState.errors.nueva.message}</span>}</label>
          <label className="qc-field"><span>Confirmar</span><input type="password" autoComplete="new-password" {...pwd.register('confirmar')} />{pwd.formState.errors.confirmar && <span className="qc-err">{pwd.formState.errors.confirmar.message}</span>}</label>
          <button type="submit" className="btn qc-btn-primary" disabled={enviando}>Cambiar</button>
        </form>

        <button type="button" className="btn qc-btn-secondary" onClick={salir}>Cerrar sesión</button>
      </div>
    </PageLayout>
  );
}
