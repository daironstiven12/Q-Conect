import { useLayoutEffect, type RefObject } from 'react';
import { ArrowUp } from 'lucide-react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  max: number;
  busy: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}

/** Auto-growing textarea: Enter sends, Shift+Enter adds a line. Counter keeps the 500-char limit. */
export function ChatComposer({ value, onChange, onSend, max, busy, inputRef }: Props) {
  const canSend = Boolean(value.trim()) && !busy;
  const near = value.length >= max * 0.9;

  // grow with content up to the CSS max-height
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    // scrollbar only once the CSS max-height is reached
    el.style.overflowY = el.scrollHeight > el.clientHeight + 1 ? 'auto' : 'hidden';
  }, [value, inputRef]);

  return (
    <form
      className="qcb-composer"
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
    >
      <div className="qcb-composer__box">
        <label htmlFor="qcb-input" className="visually-hidden">
          Mensaje
        </label>
        <textarea
          id="qcb-input"
          ref={inputRef}
          rows={1}
          value={value}
          maxLength={max}
          onChange={(e) => onChange(e.target.value.slice(0, max))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder="Escribe tu pregunta…"
          aria-describedby="qcb-count qcb-hint"
          enterKeyHint="send"
        />
        <button type="submit" className="qcb-send" disabled={!canSend} aria-label="Enviar mensaje">
          <ArrowUp size={19} aria-hidden="true" />
        </button>
      </div>
      <div className="qcb-composer__meta">
        <span id="qcb-hint" className="qcb-composer__hint">
          Enter para enviar · Shift + Enter para nueva línea
        </span>
        <span id="qcb-count" className={`qcb-composer__count${near ? ' is-near' : ''}`} aria-live={near ? 'polite' : 'off'}>
          {value.length}/{max}
        </span>
      </div>
    </form>
  );
}
