import { Minus, RotateCcw, X } from 'lucide-react';
import { Logo } from '../../../components/common/Logo';

interface Props {
  online: boolean;
  canReset: boolean;
  onReset: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

/** Green header: emblem, name, subtitle, availability, actions. */
export function ChatHeader({ online, canReset, onReset, onMinimize, onClose }: Props) {
  return (
    <header className="qcb-head">
      <span className="qcb-head__mark" aria-hidden="true">
        <Logo kind="emblema" />
      </span>
      <div className="qcb-head__id">
        <h2 id="qcb-title" className="qcb-head__name">
          Q-Conecta
        </h2>
        <p className="qcb-head__sub">
          <span className={`qcb-head__dot${online ? '' : ' is-off'}`} aria-hidden="true" />
          <span>Asistente turístico del Chocó</span>
          {online ? <span className="visually-hidden">, disponible</span> : <span className="qcb-head__state"> · Sin conexión</span>}
        </p>
      </div>
      <div className="qcb-head__actions">
        {canReset && (
          <button type="button" className="qcb-icon-btn" onClick={onReset} aria-label="Nueva conversación" title="Nueva conversación">
            <RotateCcw size={17} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="qcb-icon-btn" onClick={onMinimize} aria-label="Minimizar chat" title="Minimizar">
          <Minus size={19} aria-hidden="true" />
        </button>
        <button type="button" className="qcb-icon-btn" onClick={onClose} aria-label="Cerrar chat" title="Cerrar">
          <X size={19} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
