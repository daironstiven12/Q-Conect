import type { RefObject } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';

interface Props {
  open: boolean;
  ongoing: boolean;
  onToggle: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/** Floating button. A yellow dot marks a conversation kept while minimized. */
export function ChatLauncher({ open, ongoing, onToggle, buttonRef }: Props) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={`qcb-launcher${open ? ' is-open' : ''}`}
      aria-label={open ? 'Minimizar chat' : ongoing ? 'Abrir chat (conversación en curso)' : 'Abrir chat'}
      aria-expanded={open}
      aria-controls="qcb-panel"
      onClick={onToggle}
    >
      {open ? <ChevronDown size={24} aria-hidden="true" /> : <MessageCircle size={24} aria-hidden="true" />}
      {!open && ongoing && <span className="qcb-launcher__dot" aria-hidden="true" />}
    </button>
  );
}
