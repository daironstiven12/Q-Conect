import { useSearchParams } from 'react-router';

/**
 * URL-backed state for filters and open windows (?q=…&ver=id&editar=id&nuevo=1),
 * so the topbar search, the dashboard and direct links can drive any section.
 */
export function useQueryState() {
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? '';
  const patch = (changes: Record<string, string | null>) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true },
    );
  return { get, patch, params };
}
