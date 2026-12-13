/**
 * Verificación de correo en curso: permite cerrar el modal y continuar más tarde.
 * Los tiempos replican los valores por defecto del backend
 * (EMAIL_VERIFICATION_CODE_EXPIRE_MINUTES y EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS);
 * el backend es quien los hace cumplir.
 */
export const CODIGO_LONGITUD = 6;
export const CODIGO_VIGENCIA_MS = 10 * 60 * 1000;
export const ESPERA_REENVIO_MS = 60 * 1000;

const CLAVE = 'qc-verificacion-pendiente';

export interface VerificacionPendiente {
  correo: string;
  /** Momento del último envío aceptado por el proveedor; null si el envío falló. */
  enviadoEn: number | null;
}

type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function almacenPorDefecto(): Almacen | null {
  return typeof window === 'undefined' ? null : window.sessionStorage;
}

export function leerPendiente(almacen: Almacen | null = almacenPorDefecto()): VerificacionPendiente | null {
  const crudo = almacen?.getItem(CLAVE);
  if (!crudo) return null;
  try {
    const valor: unknown = JSON.parse(crudo);
    if (
      valor && typeof valor === 'object' && 'correo' in valor && typeof valor.correo === 'string' && valor.correo &&
      'enviadoEn' in valor && (valor.enviadoEn === null || typeof valor.enviadoEn === 'number')
    ) {
      return { correo: valor.correo, enviadoEn: valor.enviadoEn };
    }
  } catch {
    // Un valor alterado se descarta.
  }
  almacen?.removeItem(CLAVE);
  return null;
}

export function guardarPendiente(pendiente: VerificacionPendiente, almacen: Almacen | null = almacenPorDefecto()): void {
  almacen?.setItem(CLAVE, JSON.stringify(pendiente));
}

export function borrarPendiente(almacen: Almacen | null = almacenPorDefecto()): void {
  almacen?.removeItem(CLAVE);
}

/** Verificación tras un envío: con la hora actual si Brevo lo aceptó, o null si no. */
export function pendienteTrasEnvio(correo: string, aceptado: boolean, ahora: number = Date.now()): VerificacionPendiente {
  return { correo, enviadoEn: aceptado ? ahora : null };
}

/** Milisegundos que le quedan al código; 0 si venció o no se envió. */
export function vigenciaRestante(enviadoEn: number | null, ahora: number): number {
  return enviadoEn === null ? 0 : Math.max(0, enviadoEn + CODIGO_VIGENCIA_MS - ahora);
}

/** Milisegundos hasta poder pedir otro código; 0 si ya se puede. */
export function esperaReenvio(enviadoEn: number | null, ahora: number): number {
  return enviadoEn === null ? 0 : Math.max(0, enviadoEn + ESPERA_REENVIO_MS - ahora);
}

/** «9:05» a partir de milisegundos, redondeando hacia arriba. */
export function formatoMinutos(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Solo dígitos, como máximo CODIGO_LONGITUD; sirve para pegar el código completo. */
export function digitosDe(texto: string): string[] {
  return texto.replace(/\D/g, '').slice(0, CODIGO_LONGITUD).split('');
}
