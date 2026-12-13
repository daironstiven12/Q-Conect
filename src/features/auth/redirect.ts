/** Paths that must never be the post-login target (would loop or make no sense). */
const EXCLUIDAS = ['/iniciar-sesion', '/sesion-caducada', '/registro', '/olvide-contrasena', '/reset-password', '/restablecer-contrasena', '/verify-email', '/verificar-correo'];

/**
 * Returns `from` only if it is an internal app path (e.g. "/admin/x?y=1").
 * Rejects absolute/protocol-relative URLs ("https://…", "//evil", "/\\evil"), control chars and auth pages.
 */
export function rutaInternaSegura(from: unknown): string | null {
  if (typeof from !== 'string' || from.length > 2048) return null;
  if (!from.startsWith('/') || from.startsWith('//') || from.includes('\\')) return null;
  for (let i = 0; i < from.length; i++) if (from.charCodeAt(i) < 0x20) return null;
  let url: URL;
  try { url = new URL(from, window.location.origin); } catch { return null; }
  if (url.origin !== window.location.origin) return null;
  if (EXCLUIDAS.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) return null;
  return url.pathname + url.search + url.hash;
}
