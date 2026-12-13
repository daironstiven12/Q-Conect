import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Open modals, top-most last: only the top one handles Escape / Tab. */
const stack: string[] = [];

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** dialog = centered window; drawer = side panel (detail views). */
  variant?: 'dialog' | 'drawer';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: ReactNode;
  children: ReactNode;
  /** While true the modal cannot be dismissed (saving). */
  busy?: boolean;
  role?: 'dialog' | 'alertdialog';
  /** Header icon or extra element (left of the title). */
  icon?: ReactNode;
}

/**
 * Accessible overlay window: portal, focus trap, Escape, focus restore,
 * body scroll lock. Full screen on phones (CSS).
 */
export function Modal({ open, ...rest }: ModalProps) {
  if (!open) return null;
  return createPortal(<ModalWindow {...rest} />, document.body);
}

function ModalWindow({ onClose, title, description, variant = 'dialog', size = 'md', footer, children, busy, role = 'dialog', icon }: Omit<ModalProps, 'open'>) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => {
    closeRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    stack.push(id);
    document.body.classList.add('gx-modal-open');
    const el = ref.current!;
    const first = el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector('.gx-modal__body')?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? el).focus({ preventScroll: true });

    function onKey(e: KeyboardEvent) {
      if (stack[stack.length - 1] !== id) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (!busyRef.current) closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const a = items[0];
      const z = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(id), 1);
      if (!stack.length) document.body.classList.remove('gx-modal-open');
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [id]);

  return (
    <div className={`gx-overlay gx-overlay--${variant}`} onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div
        ref={ref}
        className={`gx-modal gx-modal--${variant} gx-modal--${size}`}
        role={role}
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={description ? `${id}-d` : undefined}
        aria-busy={busy || undefined}
        tabIndex={-1}
      >
        <header className="gx-modal__head">
          {icon && <span className="gx-modal__icon">{icon}</span>}
          <div className="gx-modal__titles">
            <h2 id={`${id}-t`} className="gx-modal__title">
              {title}
            </h2>
            {description && (
              <p id={`${id}-d`} className="gx-modal__desc">
                {description}
              </p>
            )}
          </div>
          <button type="button" className="gx-icon-btn gx-modal__close" onClick={onClose} disabled={busy} aria-label="Cerrar">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="gx-modal__body">{children}</div>
        {footer && <footer className="gx-modal__foot">{footer}</footer>}
      </div>
    </div>
  );
}
