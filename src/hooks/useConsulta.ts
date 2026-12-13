import { useCallback, useEffect, useState } from 'react';

export interface Consulta<T> {
  data: T | null;
  loading: boolean;
  error: string;
  recargar: () => void;
}

/** Carga asíncrona con esqueleto, error y reintento. */
export function useConsulta<T>(loader: () => Promise<T>, mensajeError = 'No se pudo cargar.'): Consulta<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setError('');
      try {
        const result = await loader();
        if (cancelled) return;
        setData(result);
      } catch {
        if (cancelled) return;
        setError(mensajeError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
    // `reload` re-dispara la consulta; el loader se recrea en cada render a propósito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  const recargar = useCallback(() => {
    setLoading(true);
    setReload((r) => r + 1);
  }, []);

  return { data, loading, error, recargar };
}
