import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { LoaderCircle, Search, X } from 'lucide-react';

export function Button({
  variant = 'secondary',
  size = 'md',
  loading,
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; loading?: boolean; icon?: ReactNode; 'data-autofocus'?: boolean }) {
  return (
    <button type={type} className={`gx-btn gx-btn--${variant} gx-btn--${size} ${className}`} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      {loading ? <LoaderCircle size={16} className="gx-spin" aria-hidden="true" /> : icon}
      <span>{loading ? 'Procesando…' : children}</span>
    </button>
  );
}

/** Square icon button; the label is mandatory (aria-label + tooltip). */
export function IconButton({ label, children, tone, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: 'danger' }) {
  return (
    <button type="button" className={`gx-icon-btn ${tone === 'danger' ? 'gx-icon-btn--danger' : ''} ${className}`} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  );
}

interface FieldShell {
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}

/** Label + control + hint/error, wired with aria-describedby / aria-invalid. */
export function Field({ label, error, hint, required, className = '', children }: FieldShell & { children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string; 'aria-required'?: boolean }) => ReactNode }) {
  const id = useId();
  const describedBy = [hint ? `${id}-h` : '', error ? `${id}-e` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`gx-field ${error ? 'gx-field--error' : ''} ${className}`}>
      <label htmlFor={id} className="gx-field__label">
        {label}
        {required && (
          <span className="gx-req" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, 'aria-required': required || undefined })}
      {hint && !error && (
        <p id={`${id}-h`} className="gx-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} className="gx-field__error">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, error, hint, required, className, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(p) => <input className="gx-input" {...p} {...rest} />}
    </Field>
  );
}

/** Numeric input bound to number | null ('' = null). */
export function NumberField({ value, onValue, label, error, hint, required, className, ...rest }: FieldShell & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { value: number | null; onValue: (v: number | null) => void }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(p) => (
        <input
          className="gx-input"
          type="number"
          inputMode="decimal"
          value={value ?? ''}
          onChange={(e) => onValue(e.target.value === '' || Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber)}
          {...p}
          {...rest}
        />
      )}
    </Field>
  );
}

export function SelectField({ label, error, hint, required, className, children, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(p) => (
        <select className="gx-input gx-select" {...p} {...rest}>
          {children}
        </select>
      )}
    </Field>
  );
}

export function TextAreaField({ label, error, hint, required, className, maxLength, value, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const len = String(value ?? '').length;
  return (
    <Field
      label={label}
      error={error}
      required={required}
      className={className}
      hint={
        maxLength ? (
          <>
            {hint}
            {hint ? ' · ' : ''}
            {len}/{maxLength} caracteres
          </>
        ) : (
          hint
        )
      }
    >
      {(p) => <textarea className="gx-input gx-textarea" maxLength={maxLength} value={value} {...p} {...rest} />}
    </Field>
  );
}

/** Search box for section toolbars. */
export function SearchBox({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <div className="gx-search">
      <Search size={17} aria-hidden="true" className="gx-search__icon" />
      <input type="search" className="gx-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
      {value && (
        <button type="button" className="gx-search__clear" onClick={() => onChange('')} aria-label="Borrar búsqueda">
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Compact labelled select for filter toolbars. */
export function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className="gx-filter">
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <select id={id} className={`gx-input gx-select ${value ? 'gx-filter--on' : ''}`} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  );
}

/** Group of fields with a heading inside large forms. */
export function FormSection({ title, description, children, icon }: { title: string; description?: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <section className="gx-fsec">
      <header className="gx-fsec__head">
        {icon && <span className="gx-fsec__icon">{icon}</span>}
        <div>
          <h3 className="gx-fsec__title">{title}</h3>
          {description && <p className="gx-fsec__desc">{description}</p>}
        </div>
      </header>
      <div className="gx-fsec__body">{children}</div>
    </section>
  );
}

export function Switch({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="gx-switch-row">
      <button id={id} type="button" role="switch" aria-checked={checked} className="gx-switch" onClick={() => onChange(!checked)} aria-describedby={hint ? `${id}-h` : undefined}>
        <span className="gx-switch__knob" aria-hidden="true" />
      </button>
      <label htmlFor={id} className="gx-switch-row__label">
        {label}
        {hint && (
          <span id={`${id}-h`} className="gx-field__hint">
            {hint}
          </span>
        )}
      </label>
    </div>
  );
}
