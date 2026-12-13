import { useState } from 'react';
import { GestionError } from '../data/store';

/**
 * Small controlled-form helper. Validation lives in the data layer (same rules
 * the backend enforces); its Spanish field errors are shown next to each field
 * and focus moves to the first invalid control.
 */
export function useFormState<T extends object>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  function set<K extends keyof T>(key: K, value: T[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key as string])
      setErrors((e) => {
        const next = { ...e };
        delete next[key as string];
        return next;
      });
  }

  async function submit(action: (v: T) => Promise<void>) {
    setBusy(true);
    setFormError('');
    setErrors({});
    try {
      await action(values);
      return true;
    } catch (e) {
      if (e instanceof GestionError) {
        setErrors(e.fieldErrors);
        setFormError(e.message);
        window.setTimeout(focusFirstInvalid, 0);
      } else setFormError('No se pudo guardar. Inténtalo de nuevo.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { values, set, setValues, errors, setErrors, formError, setFormError, busy, submit };
}

/** Focus the first invalid control of the top-most open window. */
export function focusFirstInvalid() {
  const modals = document.querySelectorAll('.gx-modal');
  const scope = modals[modals.length - 1] ?? document;
  const el = scope.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!el) return;
  (el.matches('fieldset') ? el.querySelector<HTMLElement>('input') : el)?.focus();
}
