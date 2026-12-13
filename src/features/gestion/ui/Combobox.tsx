import { useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { normalizar } from './format';

export interface ComboOption {
  value: string;
  label: string;
  /** Secondary line, e.g. the municipality of a node. */
  hint?: string;
  disabled?: boolean;
}

/**
 * Searchable select (ARIA 1.2 combobox + listbox). Type to filter,
 * ↑/↓ to move, Enter to choose, Escape to close.
 */
export function Combobox({
  label,
  value,
  onChange,
  options,
  placeholder = 'Escribe para buscar…',
  error,
  hint,
  required,
  emptyText = 'Sin coincidencias.',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ComboOption[];
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  emptyText?: string;
}) {
  const id = useId();
  const selected = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    const q = normalizar(query);
    if (!q) return options;
    return options.filter((o) => normalizar(`${o.label} ${o.hint ?? ''}`).includes(q));
  }, [options, query]);

  function openList() {
    setOpen(true);
    setQuery('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
  }
  function choose(o: ComboOption | undefined) {
    if (!o || o.disabled) return;
    onChange(o.value);
    setOpen(false);
    setQuery('');
  }
  function move(delta: number) {
    if (!open) return openList();
    const n = filtered.length;
    if (!n) return;
    let i = active;
    for (let k = 0; k < n; k++) {
      i = (i + delta + n) % n;
      if (!filtered[i].disabled) break;
    }
    setActive(i);
    listRef.current?.children[i]?.scrollIntoView({ block: 'nearest' });
  }
  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      choose(filtered[active]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery('');
    }
  }
  const describedBy = [hint && !error ? `${id}-h` : '', error ? `${id}-e` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`gx-field gx-combo ${error ? 'gx-field--error' : ''}`}>
      <label htmlFor={`${id}-i`} className="gx-field__label" id={`${id}-l`}>
        {label}
        {required && (
          <span className="gx-req" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <div className={`gx-combo__box ${open ? 'is-open' : ''}`}>
        <input
          ref={inputRef}
          id={`${id}-i`}
          className="gx-input gx-combo__input"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-lb`}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${id}-o${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          placeholder={selected ? '' : placeholder}
          value={open ? query : (selected?.label ?? '')}
          onChange={(e) => {
            if (!open) setOpen(true);
            setQuery(e.target.value);
            setActive(0);
          }}
          onClick={() => !open && openList()}
          onBlur={(e) => {
            if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
              setOpen(false);
              setQuery('');
            }
          }}
          onKeyDown={onKey}
        />
        {value && !required ? (
          <button type="button" className="gx-combo__btn" aria-label={`Quitar selección de ${label}`} onClick={() => onChange('')}>
            <X size={15} aria-hidden="true" />
          </button>
        ) : (
          <ChevronDown size={17} className="gx-combo__chev" aria-hidden="true" />
        )}
        {open && (
          <ul id={`${id}-lb`} ref={listRef} role="listbox" aria-labelledby={`${id}-l`} className="gx-combo__list" tabIndex={-1}>
            {filtered.length === 0 && <li className="gx-combo__empty">{emptyText}</li>}
            {filtered.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={o.value === value}
                aria-disabled={o.disabled || undefined}
                className={`gx-combo__opt ${i === active ? 'is-active' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
              >
                <span className="gx-combo__opt-text">
                  <span>{o.label}</span>
                  {o.hint && <small>{o.hint}</small>}
                </span>
                {o.value === value && <Check size={16} aria-hidden="true" />}
              </li>
            ))}
          </ul>
        )}
      </div>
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
