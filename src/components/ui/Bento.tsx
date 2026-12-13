import { useEffect, useState, type ReactNode } from 'react';
import { EstadoError, EstadoVacio } from './primitives';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export type BentoSpan = 4 | 6 | 8 | 12;

/** Cuadrícula bento K2: 12 columnas en escritorio, 8 en tableta, 1 en móvil. */
export function BentoGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`qc-bento ${className}`.trim()}>{children}</div>;
}

export function BentoCard({
  span = 4,
  titulo,
  eyebrow,
  accion,
  children,
  className = '',
  variante,
}: {
  span?: BentoSpan;
  titulo?: string;
  eyebrow?: string;
  accion?: ReactNode;
  children: ReactNode;
  className?: string;
  variante?: 'welcome';
}) {
  const clases = [
    'qc-bento__card',
    `qc-bento__span-${span}`,
    variante === 'welcome' ? 'qc-bento__card--welcome qc-k2-welcome' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <article className={clases}>
      {(titulo || eyebrow || accion) && (
        <header className="qc-k2-card__header">
          <div>
            {eyebrow && <p className="qc-k2-card__eyebrow">{eyebrow}</p>}
            {titulo && <h2 className="qc-k2-card__title">{titulo}</h2>}
          </div>
          {accion}
        </header>
      )}
      {children}
    </article>
  );
}

export type EstadoTarjeta = 'cargando' | 'vacio' | 'error' | 'listo';

/** Esqueleto de carga accesible; sin animación si prefers-reduced-motion. */
export function BentoSkeleton({ lineas = 3, bloque = false }: { lineas?: number; bloque?: boolean }) {
  return (
    <div className="qc-k2-skeleton" aria-hidden="true">
      <div className="qc-k2-skeleton__line qc-k2-skeleton__line--title" />
      {bloque ? (
        <div className="qc-k2-skeleton__block" />
      ) : (
        Array.from({ length: lineas }, (_, i) => <div key={i} className="qc-k2-skeleton__line" />)
      )}
    </div>
  );
}

/**
 * Tarjeta bento con esqueleto de carga, estado vacío, error y contenido listo.
 * Todas las tarjetas de resumen pasan por aquí.
 */
export function BentoCardAsync({
  span = 4,
  titulo,
  eyebrow,
  accion,
  className = '',
  variante,
  loading = false,
  error = '',
  empty = false,
  emptyMessage = 'Sin datos registrados.',
  errorMessage = 'No se pudo cargar esta información.',
  onReintentar,
  skeletonLineas = 3,
  skeletonBloque = false,
  children,
}: {
  span?: BentoSpan;
  titulo: string;
  eyebrow?: string;
  accion?: ReactNode;
  className?: string;
  variante?: 'welcome';
  loading?: boolean;
  error?: string;
  empty?: boolean;
  emptyMessage?: string;
  errorMessage?: string;
  onReintentar?: () => void;
  skeletonLineas?: number;
  skeletonBloque?: boolean;
  children: ReactNode;
}) {
  let estado: EstadoTarjeta = 'listo';
  if (loading) estado = 'cargando';
  else if (error) estado = 'error';
  else if (empty) estado = 'vacio';

  return (
    <BentoCard
      span={span}
      titulo={titulo}
      eyebrow={eyebrow}
      accion={accion}
      className={className}
      variante={variante}
    >
      <div className="qc-k2-card__body" data-estado={estado}>
        {estado === 'cargando' && (
          <>
            <span className="qc-k2-sr-status" role="status">
              Cargando…
            </span>
            <BentoSkeleton lineas={skeletonLineas} bloque={skeletonBloque} />
          </>
        )}
        {estado === 'error' && (
          <EstadoError mensaje={error || errorMessage} onReintentar={onReintentar} />
        )}
        {estado === 'vacio' && <EstadoVacio mensaje={emptyMessage} />}
        {estado === 'listo' && children}
      </div>
    </BentoCard>
  );
}

/** Contador numérico animado; se anima solo si no hay prefers-reduced-motion. */
export function ContadorAnimado({
  value,
  duration = 900,
  className = '',
  formato = (n: number) => String(n),
}: {
  value: number;
  duration?: number;
  className?: string;
  formato?: (n: number) => string;
}) {
  const reduced = usePrefersReducedMotion();
  if (reduced) return <span className={className}>{formato(value)}</span>;
  return <ContadorAnimadoMotion value={value} duration={duration} className={className} formato={formato} />;
}

function ContadorAnimadoMotion({
  value,
  duration,
  className,
  formato,
}: {
  value: number;
  duration: number;
  className: string;
  formato: (n: number) => string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    let cancelled = false;
    const start = performance.now();
    const to = Number.isFinite(value) ? value : 0;
    const tick = (now: number) => {
      if (cancelled) return;
      const t = duration <= 0 ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(to * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return <span className={className}>{formato(display)}</span>;
}
