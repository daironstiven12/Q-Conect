import type { ReactNode } from 'react';
import { Inbox, Info } from 'lucide-react';
import { DEMO_NOTICE } from '../data/demoData';

/** Section intro: description + primary action. */
export function SectionHead({ description, actions }: { description: ReactNode; actions?: ReactNode }) {
  return (
    <div className="gx-sechead">
      <p className="gx-sechead__desc">{description}</p>
      {actions && <div className="gx-sechead__actions">{actions}</div>}
    </div>
  );
}

export function Toolbar({ children, count, onClear }: { children: ReactNode; count: ReactNode; onClear?: () => void }) {
  return (
    <div className="gx-toolbar" role="search">
      <div className="gx-toolbar__controls">{children}</div>
      <div className="gx-toolbar__meta">
        <span className="gx-toolbar__count" aria-live="polite">
          {count}
        </span>
        {onClear && (
          <button type="button" className="gx-link-btn" onClick={onClear}>
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="gx-empty">
      <span className="gx-empty__icon" aria-hidden="true">
        <Inbox size={26} />
      </span>
      <p className="gx-empty__title">{title}</p>
      {text && <p className="gx-empty__text">{text}</p>}
      {action}
    </div>
  );
}

export function DemoNotice({ compact }: { compact?: boolean }) {
  return (
    <p className={`gx-demo ${compact ? 'gx-demo--compact' : ''}`}>
      <Info size={16} aria-hidden="true" />
      <span>
        <strong>Modo demostración.</strong> {DEMO_NOTICE} Los cambios solo duran mientras la pestaña esté abierta.
      </span>
    </p>
  );
}

/** Definition list for detail panels. */
export function DetailList({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="gx-dl">
      {items.map(([k, v]) => (
        <div key={k} className="gx-dl__row">
          <dt>{k}</dt>
          <dd>{v ?? <span className="gx-muted">Sin dato registrado</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export const SinDato = () => <span className="gx-muted">Sin dato registrado</span>;

