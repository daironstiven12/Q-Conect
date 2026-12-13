/** Formatting helpers (es-CO). */
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Word-prefix match, like the public destinations search. */
export function coincide(texto: string, q: string) {
  const query = normalizar(q);
  if (!query) return true;
  const words = normalizar(texto).split(/[^a-z0-9ñ]+/);
  return query.split(/\s+/).every((t) => words.some((w) => w.startsWith(t)));
}

const nf = new Intl.NumberFormat('es-CO');
export const numero = (n: number) => nf.format(n);
export const cop = (n: number | null) => (n === null ? null : `$${nf.format(n)}`);
export const km = (n: number | null) => (n === null ? null : `${nf.format(n)} km`);
export function minutos(n: number | null) {
  if (n === null) return null;
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
export const coord = (n: number | null) => (n === null ? '—' : n.toFixed(5));
export const bytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

const df = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
export const fecha = (iso: string) => df.format(new Date(iso));
export function hace(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return fecha(iso);
}
