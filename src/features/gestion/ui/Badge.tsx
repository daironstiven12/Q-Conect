import type { ReactNode } from 'react';
import { ESTADO_LABEL } from '../data/catalogs';
import type { EstadoVerificacion } from '../data/types';

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand';

export function Badge({ tone = 'neutral', children, dot = true }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`gx-badge gx-badge--${tone}`}>
      {dot && <span className="gx-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

const ESTADO_TONE: Record<EstadoVerificacion, Tone> = { pending: 'warning', in_review: 'info', verified: 'success', needs_update: 'danger' };

export function EstadoBadge({ estado }: { estado: EstadoVerificacion }) {
  return <Badge tone={ESTADO_TONE[estado]}>{ESTADO_LABEL[estado]}</Badge>;
}

/** Record status from archived_at (the only status column of the model). */
export function RegistroBadge({ archivado, activo = 'Activo', inactivo = 'Archivado' }: { archivado: boolean; activo?: string; inactivo?: string }) {
  return <Badge tone={archivado ? 'neutral' : 'brand'}>{archivado ? inactivo : activo}</Badge>;
}
