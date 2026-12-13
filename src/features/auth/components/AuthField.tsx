import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Eye, EyeOff, Lock, type LucideIcon } from 'lucide-react';

interface AuthFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'placeholder'> {
  /** Accessible label, also shown as placeholder inside the field. */
  label: string;
  icon: LucideIcon;
  error?: string;
  trailing?: ReactNode;
}

/**
 * Input with leading icon for the auth forms. Accepts react-hook-form's
 * `register()` props (including `ref`, a regular prop in React 19).
 */
export function AuthField({ label, icon: Icon, error, trailing, className, ...inputProps }: AuthFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={['auth-field', error ? 'auth-field--invalid' : '', className].filter(Boolean).join(' ')}>
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <div className="auth-field__control">
        <Icon className="auth-field__icon" size={20} strokeWidth={1.8} aria-hidden="true" />
        <input
          id={id}
          className="auth-field__input"
          placeholder={label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {trailing}
      </div>
      {error && (
        <p className="auth-field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

type PasswordFieldProps = Omit<AuthFieldProps, 'icon' | 'type' | 'trailing'>;

/** Password input with its own show/hide toggle. */
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const name = props.label.toLowerCase();
  return (
    <AuthField
      {...props}
      icon={Lock}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className="auth-field__toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Ocultar ${name}` : `Mostrar ${name}`}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      }
    />
  );
}
