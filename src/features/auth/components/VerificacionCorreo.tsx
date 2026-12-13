import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { Check, CircleCheck, Clock, Loader2, Mail, MailCheck, PencilLine, RotateCw, X } from 'lucide-react';
import { siteConfig } from '../../../config/site';
import { useAuth } from '../AuthProvider';
import type { AuthError } from '../types';
import {
  CODIGO_LONGITUD, borrarPendiente, digitosDe, esperaReenvio, formatoMinutos, guardarPendiente, pendienteTrasEnvio, vigenciaRestante,
} from '../verificacionPendiente';

type Mensaje = { tipo: 'error' | 'info'; texto: string } | null;

const VACIO: string[] = Array.from({ length: CODIGO_LONGITUD }, () => '');

function useAhora(): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return ahora;
}

interface PanelProps {
  correo: string;
  /** Último envío aceptado por Brevo; null si no se conoce o si falló. */
  enviadoEn: number | null;
  /** El backend informó que Brevo no aceptó el último código. */
  envioFallido?: boolean;
  onCorregirCorreo?: () => void;
  onVerificado?: () => void;
  /** id del título, para que el diálogo lo use como nombre accesible. */
  tituloId?: string;
}

/** Contenido de la verificación por código; se usa en el modal y en /verify-email. */
export function VerificacionCodigo({ correo, enviadoEn: enviadoInicial, envioFallido = false, onCorregirCorreo, onVerificado, tituloId }: PanelProps) {
  const { verificarCodigo, reenviarVerificacion } = useAuth();
  const ahora = useAhora();
  const idPropio = useId();
  const titulo = tituloId ?? `${idPropio}-titulo`;
  const etiquetaCodigo = `${idPropio}-codigo`;
  const casillas = useRef<Array<HTMLInputElement | null>>([]);
  const enCurso = useRef(false);

  const [digitos, setDigitos] = useState<string[]>(VACIO);
  const [enviadoEn, setEnviadoEn] = useState<number | null>(enviadoInicial);
  const [agotado, setAgotado] = useState(false);
  const [sinEnvio, setSinEnvio] = useState(envioFallido);
  const [verificando, setVerificando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [verificado, setVerificado] = useState(false);
  const [mensaje, setMensaje] = useState<Mensaje>(
    envioFallido ? { tipo: 'error', texto: 'No pudimos enviar el código a tu correo. Pulsa «Reenviar código» para intentarlo de nuevo.' } : null,
  );

  const vigencia = vigenciaRestante(enviadoEn, ahora);
  const espera = esperaReenvio(enviadoEn, ahora);
  const codigo = digitos.join('');
  const completo = codigo.length === CODIGO_LONGITUD;
  // Sin fecha de envío conocida (se retoma más tarde) el backend decide si el código sigue vigente.
  const sinCodigoVigente = sinEnvio || agotado || (enviadoEn !== null && vigencia === 0);

  useEffect(() => { casillas.current[0]?.focus(); }, []);

  function enfocar(indice: number) {
    casillas.current[Math.max(0, Math.min(CODIGO_LONGITUD - 1, indice))]?.focus();
  }

  function colocar(desde: number, nuevos: string[]) {
    setDigitos((actual) => {
      const copia = [...actual];
      nuevos.forEach((d, i) => { if (desde + i < CODIGO_LONGITUD) copia[desde + i] = d; });
      return copia;
    });
    enfocar(desde + nuevos.length);
  }

  function alEscribir(indice: number, valor: string) {
    const nuevos = digitosDe(valor);
    if (nuevos.length === 0) { setDigitos((a) => a.map((d, i) => (i === indice ? '' : d))); return; }
    // Autocompletado del sistema (one-time-code) o varias teclas: se reparte desde el inicio.
    colocar(nuevos.length === CODIGO_LONGITUD ? 0 : indice, nuevos.length === CODIGO_LONGITUD ? nuevos : nuevos.slice(-1));
  }

  function alPulsar(indice: number, evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'Backspace' && !digitos[indice] && indice > 0) {
      evento.preventDefault();
      setDigitos((a) => a.map((d, i) => (i === indice - 1 ? '' : d)));
      enfocar(indice - 1);
    } else if (evento.key === 'ArrowLeft') { evento.preventDefault(); enfocar(indice - 1); }
    else if (evento.key === 'ArrowRight') { evento.preventDefault(); enfocar(indice + 1); }
  }

  function alPegar(indice: number, evento: ClipboardEvent<HTMLInputElement>) {
    const nuevos = digitosDe(evento.clipboardData.getData('text'));
    if (nuevos.length === 0) return;
    evento.preventDefault();
    colocar(nuevos.length === CODIGO_LONGITUD ? 0 : indice, nuevos);
  }

  async function verificar(evento: FormEvent) {
    evento.preventDefault();
    if (enCurso.current || !completo || sinCodigoVigente) return;
    enCurso.current = true; setVerificando(true); setMensaje(null);
    try {
      await verificarCodigo(correo, codigo);
      borrarPendiente();
      setVerificado(true);
      onVerificado?.();
    } catch (err) {
      const e = err as AuthError;
      setMensaje({ tipo: 'error', texto: e.message });
      if (e.code === 'demasiados_intentos') setAgotado(true);
      setDigitos(VACIO);
      enfocar(0);
    } finally {
      enCurso.current = false; setVerificando(false);
    }
  }

  async function reenviar() {
    if (enCurso.current || espera > 0) return;
    enCurso.current = true; setReenviando(true); setMensaje(null);
    try {
      await reenviarVerificacion(correo);
      const nueva = pendienteTrasEnvio(correo, true);
      setEnviadoEn(nueva.enviadoEn); setAgotado(false); setSinEnvio(false); setDigitos(VACIO);
      guardarPendiente(nueva);
      setMensaje({ tipo: 'info', texto: 'Te enviamos un código nuevo. El anterior ya no es válido.' });
      enfocar(0);
    } catch (err) {
      setMensaje({ tipo: 'error', texto: (err as AuthError).message });
    } finally {
      enCurso.current = false; setReenviando(false);
    }
  }

  if (verificado) {
    return (
      <div className="vc-body vc-body--exito">
        <span className="vc-icon vc-icon--exito" aria-hidden="true"><CircleCheck size={48} /></span>
        <h2 id={titulo} className="vc-title">¡Tu cuenta está activa!</h2>
        <p className="vc-text" role="status">Verificamos tu correo electrónico. Ya puedes iniciar sesión con tu correo y tu contraseña.</p>
        <Link className="vc-btn vc-btn--primary" to="/iniciar-sesion" state={{ correo }}>Iniciar sesión</Link>
      </div>
    );
  }

  return (
    <form className="vc-body" noValidate onSubmit={verificar} aria-describedby={`${idPropio}-texto`}>
      <span className="vc-icon" aria-hidden="true"><MailCheck size={46} strokeWidth={1.8} /><span className="vc-icon__badge"><Check size={14} strokeWidth={3} /></span></span>
      <h2 id={titulo} className="vc-title">Verifica tu correo electrónico</h2>
      <p id={`${idPropio}-texto`} className="vc-text">
        {sinEnvio
          ? 'Tu cuenta fue creada, pero aún no pudimos enviarte el código. Para activarla, solicita un código nuevo; lo enviaremos a:'
          : enviadoEn === null
            ? 'Para activar tu cuenta, ingresa el último código de verificación que enviamos a:'
            : 'Tu cuenta fue creada correctamente. Para activarla, ingresa el código de verificación que enviamos a:'}
      </p>
      <p className="vc-email"><Mail size={18} aria-hidden="true" /> <strong>{correo}</strong></p>

      <span id={etiquetaCodigo} className="vc-label">Código de verificación</span>
      <div className="vc-code" role="group" aria-labelledby={etiquetaCodigo}>
        {digitos.map((d, i) => (
          <input
            key={i}
            ref={(el) => { casillas.current[i] = el; }}
            className="vc-code__digit"
            value={d}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`Dígito ${i + 1} de ${CODIGO_LONGITUD}`}
            aria-invalid={mensaje?.tipo === 'error' && !d ? true : undefined}
            disabled={verificando}
            onChange={(e) => alEscribir(i, e.target.value)}
            onKeyDown={(e) => alPulsar(i, e)}
            onPaste={(e) => alPegar(i, e)}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>

      <p className={`vc-timer${vigencia === 0 ? ' vc-timer--vencido' : ''}`} aria-live="polite">
        <Clock size={16} aria-hidden="true" />{' '}
        {sinEnvio ? 'Aún no hay un código vigente.'
          : agotado ? 'Este código ya no es válido. Solicita uno nuevo.'
          : enviadoEn === null ? 'Ingresa el último código que recibiste o solicita uno nuevo.'
          : vigencia > 0 ? `El código expira en ${formatoMinutos(vigencia)}.`
          : 'El código expiró. Solicita uno nuevo.'}
      </p>

      <div className="vc-feedback" aria-live="assertive">
        {mensaje && <p className={`vc-alert vc-alert--${mensaje.tipo}`} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>{mensaje.texto}</p>}
      </div>

      <button type="submit" className="vc-btn vc-btn--primary" disabled={!completo || verificando || sinCodigoVigente}>
        {verificando ? <><Loader2 className="vc-spin" size={20} aria-hidden="true" /> Verificando…</> : <><Check size={20} aria-hidden="true" /> Verificar cuenta</>}
      </button>

      <div className="vc-divider"><span>¿No recibiste el código?</span></div>
      <button type="button" className="vc-btn vc-btn--outline" onClick={reenviar} disabled={espera > 0 || reenviando || verificando}>
        {reenviando ? <Loader2 className="vc-spin" size={18} aria-hidden="true" /> : <RotateCw size={18} aria-hidden="true" />}
        <span>{reenviando ? 'Enviando…' : 'Reenviar código'}</span>
        {espera > 0 && !reenviando && <span className="vc-btn__hint">(en {Math.ceil(espera / 1000)} s)</span>}
      </button>
      <p className="vc-hint">Revisa también la carpeta de spam o correo no deseado.</p>
      {onCorregirCorreo && (
        <button type="button" className="vc-link" onClick={onCorregirCorreo}>
          <PencilLine size={16} aria-hidden="true" /> Corregir correo electrónico
        </button>
      )}
    </form>
  );
}

interface ModalProps {
  correo: string;
  enviadoEn: number | null;
  onCorregirCorreo: () => void;
  /** Cierre confirmado: la verificación queda pendiente para continuar después. */
  onCerrar: () => void;
}

/** Modal flotante sobre el formulario de registro, con cierre controlado. */
export function VerificacionCorreoModal({ correo, enviadoEn, onCorregirCorreo, onCerrar }: ModalProps) {
  const tituloId = useId();
  const dialogo = useRef<HTMLDivElement>(null);
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const [verificado, setVerificado] = useState(false);
  const pedirCierre = () => (verificado ? onCerrar() : setConfirmarCierre(true));

  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const foco = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => { document.body.style.overflow = anterior; foco?.focus(); };
  }, []);

  function alPulsar(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key === 'Escape') { evento.preventDefault(); pedirCierre(); return; }
    if (evento.key !== 'Tab' || !dialogo.current) return;
    const enfocables = Array.from(dialogo.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled)'));
    const primero = enfocables[0]; const ultimo = enfocables[enfocables.length - 1];
    if (!primero || !ultimo) return;
    if (evento.shiftKey && document.activeElement === primero) { evento.preventDefault(); ultimo.focus(); }
    else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primero.focus(); }
  }

  return createPortal(
    <div className="vc-overlay">
      <div ref={dialogo} className="vc-dialog" role="dialog" aria-modal="true" aria-labelledby={tituloId} onKeyDown={alPulsar}>
        <Decoracion />
        <img className="vc-logo" src={siteConfig.logoNameSrc} alt={siteConfig.logoAlt} width={480} height={156} />
        <button type="button" className="vc-close" aria-label="Cerrar la verificación" onClick={pedirCierre}><X size={22} aria-hidden="true" /></button>
        {confirmarCierre && <Confirmacion onSeguir={() => setConfirmarCierre(false)} onSalir={onCerrar} tituloId={tituloId} />}
        {/* Oculto, no desmontado: conserva el código escrito y el último envío al volver. */}
        <div hidden={confirmarCierre}>
          <VerificacionCodigo
            correo={correo}
            enviadoEn={enviadoEn}
            envioFallido={enviadoEn === null}
            onCorregirCorreo={onCorregirCorreo}
            onVerificado={() => setVerificado(true)}
            tituloId={confirmarCierre ? undefined : tituloId}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Confirmacion({ onSeguir, onSalir, tituloId }: { onSeguir: () => void; onSalir: () => void; tituloId: string }) {
  const seguir = useRef<HTMLButtonElement>(null);
  useEffect(() => { seguir.current?.focus(); }, []);
  return (
    <div className="vc-body">
      <h2 id={tituloId} className="vc-title">¿Salir de la verificación?</h2>
      <p className="vc-text">Tu cuenta ya está creada, pero no se activará hasta que ingreses el código. Podrás continuar más tarde desde esta página o desde «Verificar correo».</p>
      <button ref={seguir} type="button" className="vc-btn vc-btn--primary" onClick={onSeguir}>Seguir verificando</button>
      <button type="button" className="vc-btn vc-btn--outline" onClick={onSalir}>Salir por ahora</button>
    </div>
  );
}

function Decoracion(): ReactNode {
  return (
    <>
      <svg className="vc-deco vc-deco--top" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="vc-deco__yellow" d="M60 0 C 120 6, 190 30, 220 92 L220 0 Z" />
        <path className="vc-deco__green" d="M140 0 C 175 8, 205 30, 220 58 L220 0 Z" />
      </svg>
      <svg className="vc-deco vc-deco--bottom" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="vc-deco__yellow" d="M0 18 C 90 4, 200 30, 300 70 L0 70 Z" />
        <path className="vc-deco__green" d="M600 26 C 470 40, 330 58, 230 70 L600 70 Z" />
      </svg>
    </>
  );
}
