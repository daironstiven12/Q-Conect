import { useCallback, useEffect, useRef, useState } from 'react';
import { toUiError, type UiError } from './destinationErrors.ts';

interface Settled<T> {
  key: string;
  data?: T;
  error?: UiError;
}

export interface ApiQuery<T> {
  /** Respuesta de la clave actual; undefined mientras carga o si falló. */
  data: T | undefined;
  /** Última respuesta correcta, aunque sea de una clave anterior (evita parpadeos al filtrar). */
  previous: T | undefined;
  error: UiError | undefined;
  loading: boolean;
  /** Repite la consulta (reintento o datos modificados). */
  reload: () => void;
}

/**
 * Consulta GET ligada a una clave (filtros, página, id). Cada cambio de clave cancela la
 * petición anterior y una respuesta tardía de otra clave nunca sobrescribe la actual.
 * La petición se difiere un ciclo para que el doble montaje de StrictMode no la duplique.
 * Con clave null no consulta.
 */
export function useApiQuery<T>(key: string | null, fetcher: (signal: AbortSignal) => Promise<T>): ApiQuery<T> {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [previous, setPrevious] = useState<T | undefined>(undefined);
  const fetcherRef = useRef(fetcher);
  const requestKey = key === null ? null : `${key}#${attempt}`;

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    if (requestKey === null) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetcherRef.current(controller.signal).then(
        (data) => {
          if (controller.signal.aborted) return;
          setSettled({ key: requestKey, data });
          setPrevious(data);
        },
        (error: unknown) => {
          const ui = toUiError(error);
          if (!ui.cancelled && !controller.signal.aborted) setSettled({ key: requestKey, error: ui });
        },
      );
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [requestKey]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const current = settled && settled.key === requestKey ? settled : null;
  return {
    data: current?.data,
    previous,
    error: current?.error,
    loading: requestKey !== null && current === null,
    reload,
  };
}
