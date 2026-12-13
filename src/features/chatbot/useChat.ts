import { useEffect, useState } from 'react';
import { MockChatService, HttpChatService, type ChatMensaje } from './ChatService';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

const SESSION_KEY = 'qc-chat';
/** Message times live apart from `qc-chat`, so the history sent to the API keeps its shape. */
const HORAS_KEY = 'qc-chat-horas';
export const MAX_CHARS = 500;

const useMocks = import.meta.env.VITE_USE_MOCKS !== 'false';
const service = useMocks ? new MockChatService() : new HttpChatService(import.meta.env.VITE_API_URL ?? ''); // TODO(backend)

export type TipoError = '' | 'error' | 'limite' | 'lenta' | 'sin_conexion';

function load<T>(key: string, fallback: T): T {
  try {
    const s = sessionStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* noop */
  }
}

/**
 * Chat state + sending, unchanged in behaviour: same service, same
 * `(texto, historial)` call, same session persistence. UI-only extras:
 * message times and a retry that re-sends the failed message.
 */
export function useChat() {
  const [mensajes, setMensajes] = useState<ChatMensaje[]>(() => load(SESSION_KEY, []));
  const [horas, setHoras] = useState<number[]>(() => load(HORAS_KEY, []));
  const [input, setInput] = useState('');
  const [escribiendo, setEscribiendo] = useState(false);
  const [error, setError] = useState('');
  const [tipoError, setTipoError] = useState<TipoError>('');
  const online = useOnlineStatus();

  useEffect(() => save(SESSION_KEY, mensajes), [mensajes]);
  useEffect(() => save(HORAS_KEY, horas), [horas]);

  async function enviar(textoDirecto?: string, historial: ChatMensaje[] = mensajes) {
    const texto = (textoDirecto ?? input).trim();
    if (!texto || escribiendo) return;
    if (!online) {
      setTipoError('sin_conexion');
      return;
    }
    setError('');
    setTipoError('');
    const hist = historial;
    setMensajes([...hist, { rol: 'usuario', texto }]);
    setHoras((h) => {
      const base = h.slice(0, hist.length);
      while (base.length < hist.length) base.push(0); // older history without times
      return [...base, Date.now()];
    });
    if (textoDirecto === undefined) setInput('');
    setEscribiendo(true);
    try {
      const resp = await service.enviar(texto, hist);
      setMensajes((m) => [...m, { rol: 'asistente', texto: resp }]);
      setHoras((h) => [...h, Date.now()]);
    } catch {
      setTipoError('error');
      setError('No se pudo responder.');
    } finally {
      setEscribiendo(false);
    }
  }

  /** Re-send the last (unanswered) user message with the same history it had. */
  function reintentar() {
    const last = mensajes[mensajes.length - 1];
    if (!last || last.rol !== 'usuario') return;
    void enviar(last.texto, mensajes.slice(0, -1));
  }

  function reiniciar() {
    setMensajes([]);
    setHoras([]);
    setError('');
    setTipoError('');
    try {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(HORAS_KEY);
    } catch {
      /* noop */
    }
  }

  return { mensajes, horas, input, setInput, escribiendo, error, tipoError, online, enviar, reintentar, reiniciar };
}
