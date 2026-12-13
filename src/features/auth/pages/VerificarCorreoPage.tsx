import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../AuthProvider';
import { PageLayout } from '../../pages/PageLayout';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { correoSchema } from '../schemas';
import type { AuthError } from '../types';
import { VerificacionCodigo } from '../components/VerificacionCorreo';
import { leerPendiente } from '../verificacionPendiente';

type Verificacion = { token: string; estado: 'verificando' | 'verificado' | 'invalido' | 'error'; mensaje: string };

/**
 * Con ?token= verifica los enlaces de correos enviados antes del cambio a código. Sin token
 * permite retomar la verificación con el código de seis dígitos.
 */
export function VerificarCorreoPage() {
  const { verificarCorreo, user } = useAuth();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const token = searchParams.get('token')?.trim() ?? '';
  const correoInicial = correoDe(location.state) || user?.correo || '';
  const registrado = registradoDe(location.state);

  const [verificacion, setVerificacion] = useState<Verificacion | null>(null);
  const [intento, setIntento] = useState(0);
  const actual = verificacion && verificacion.token === token ? verificacion : null;

  useEffect(() => {
    if (!token) return;
    let activo = true;
    // Diferido: el doble montaje de StrictMode no debe gastar el enlace de un solo uso.
    const timer = window.setTimeout(() => {
      setVerificacion({ token, estado: 'verificando', mensaje: '' });
      verificarCorreo(token)
        .then(() => { if (activo) setVerificacion({ token, estado: 'verificado', mensaje: '' }); })
        .catch((err: AuthError) => {
          if (activo) setVerificacion({ token, estado: err.code === 'enlace_invalido' ? 'invalido' : 'error', mensaje: err.message });
        });
    }, 0);
    return () => { activo = false; window.clearTimeout(timer); };
  }, [token, verificarCorreo, intento]);

  const pendiente = leerPendiente();
  const [correo, setCorreo] = useState(correoInicial || pendiente?.correo || '');
  const [confirmado, setConfirmado] = useState(Boolean(correoInicial || pendiente));
  const [errorCorreo, setErrorCorreo] = useState('');

  function continuar(event: FormEvent) {
    event.preventDefault();
    const parsed = correoSchema.safeParse(correo.trim());
    if (!parsed.success) { setErrorCorreo(parsed.error.issues[0]?.message ?? 'Correo inválido.'); return; }
    setErrorCorreo(''); setCorreo(parsed.data); setConfirmado(true);
  }

  const estado = token ? (actual?.estado ?? 'verificando') : null;
  const mismaCuenta = pendiente && pendiente.correo === correo ? pendiente : null;

  return (
    <PageLayout title="Verificar correo">
      <DocumentTitle title="Verificar correo" />
      <div className="container qc-auth">
        {estado === 'verificando' && <div className="qc-alert qc-alert--info" role="status">Verificando tu correo…</div>}
        {estado === 'verificado' && (
          <div className="qc-alert qc-alert--success" role="status">
            Tu correo quedó verificado. <Link to={user ? '/' : '/iniciar-sesion'}>{user ? 'Volver al inicio' : 'Iniciar sesión'}</Link>
          </div>
        )}
        {estado === 'invalido' && <div className="qc-alert qc-alert--error" role="alert">{actual?.mensaje} Ingresa tu correo para recibir un código nuevo.</div>}
        {estado === 'error' && (
          <div className="qc-alert qc-alert--error" role="alert">
            {actual?.mensaje}{' '}
            <button type="button" className="btn qc-btn-secondary" onClick={() => setIntento((n) => n + 1)}>Reintentar</button>
          </div>
        )}

        {estado !== 'verificado' && estado !== 'verificando' && (
          confirmado ? (
            <div className="vc-page">
              <VerificacionCodigo
                key={correo}
                correo={correo}
                enviadoEn={mismaCuenta?.enviadoEn ?? null}
                envioFallido={mismaCuenta !== null && mismaCuenta.enviadoEn === null}
                onCorregirCorreo={() => setConfirmado(false)}
              />
            </div>
          ) : (
            <form className="qc-form" noValidate onSubmit={continuar}>
              <p>{registrado ? 'Tu cuenta fue creada. ' : ''}Ingresa el correo de tu cuenta para verificarlo con el código que te enviamos.</p>
              <label className="qc-field">
                <span>Correo electrónico</span>
                <input type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
              </label>
              {errorCorreo && <p className="qc-alert qc-alert--error" role="alert">{errorCorreo}</p>}
              <button type="submit" className="btn qc-btn-primary">Continuar</button>
            </form>
          )
        )}
      </div>
    </PageLayout>
  );
}

function correoDe(state: unknown): string {
  return state && typeof state === 'object' && 'correo' in state && typeof state.correo === 'string' ? state.correo : '';
}

function registradoDe(state: unknown): boolean {
  return Boolean(state && typeof state === 'object' && 'registrado' in state && state.registrado === true);
}
