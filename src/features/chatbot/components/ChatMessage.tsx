import type { ChatMensaje } from '../ChatService';
import { ChatRichText } from './ChatRichText';

const hora = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' });

/** One message row. User: right, solid green. Assistant: left, white card with rich content. */
export function ChatMessage({ mensaje, time, onNavigate }: { mensaje: ChatMensaje; time?: number; onNavigate: () => void }) {
  const user = mensaje.rol === 'usuario';
  return (
    <div className={`qcb-row qcb-row--${mensaje.rol}`}>
      <span className="visually-hidden">{user ? 'Tú dijiste:' : 'Q-Conecta respondió:'}</span>
      <div className={`qcb-bubble qcb-bubble--${mensaje.rol}`}>
        {user ? <p className="qcb-bubble__plain">{mensaje.texto}</p> : <ChatRichText text={mensaje.texto} onNavigate={onNavigate} />}
      </div>
      {time ? (
        <time className="qcb-time" dateTime={new Date(time).toISOString()}>
          {hora.format(time)}
        </time>
      ) : null}
    </div>
  );
}
