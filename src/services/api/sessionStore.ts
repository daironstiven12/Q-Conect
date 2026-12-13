/**
 * Token de acceso de la sesión. Solo se guarda el JWT y su vencimiento, nunca contraseñas
 * ni datos del usuario: el usuario se vuelve a pedir al backend con GET /auth/me.
 * sessionStorage sobrevive a la recarga y se borra al cerrar la pestaña, pero cualquier
 * script de la página puede leerlo; la defensa frente a XSS es no ejecutar código ajeno.
 */

const STORAGE_KEY = 'qc-access-token';
/** Se descarta el token un poco antes de su vencimiento para no enviarlo ya caducado. */
export const EXPIRY_MARGIN_MS = 10_000;

export type SessionEndReason = 'expirada' | 'cerrada';

export interface StoredSession {
  token: string;
  /** Instante de vencimiento, en milisegundos desde la época. */
  expiresAt: number;
}

export interface SessionStore {
  /** Token vigente, o null si no hay sesión o ya venció (en ese caso la descarta). */
  token(): string | null;
  /** Sesión guardada, incluso vencida, sin modificarla. */
  peek(): StoredSession | null;
  save(token: string, expiresInSeconds: number): void;
  /** Cierre de sesión pedido por el usuario. */
  clear(): void;
  /**
   * Descarta la sesión por vencimiento o por un 401. Con `token`, solo si sigue siendo el
   * guardado: varias respuestas 401 simultáneas producen un único aviso.
   */
  expire(token?: string): void;
  subscribe(listener: (reason: SessionEndReason) => void): () => void;
}

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createSessionStore(
  storage: KeyValueStorage,
  now: () => number = Date.now,
): SessionStore {
  const listeners = new Set<(reason: SessionEndReason) => void>();

  function peek(): StoredSession | null {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const value: unknown = JSON.parse(raw);
      if (
        value &&
        typeof value === 'object' &&
        'token' in value &&
        typeof value.token === 'string' &&
        value.token &&
        'expiresAt' in value &&
        typeof value.expiresAt === 'number' &&
        Number.isFinite(value.expiresAt)
      ) {
        return { token: value.token, expiresAt: value.expiresAt };
      }
    } catch {
      // Valor ilegible: se trata como si no hubiera sesión.
    }
    remove();
    return null;
  }

  function remove() {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Almacenamiento no disponible: no hay nada que borrar.
    }
  }

  function end(reason: SessionEndReason) {
    remove();
    for (const listener of [...listeners]) listener(reason);
  }

  function expire(token?: string) {
    const current = peek();
    if (!current) return;
    if (token !== undefined && current.token !== token) return;
    end('expirada');
  }

  return {
    peek,
    token() {
      const current = peek();
      if (!current) return null;
      if (now() >= current.expiresAt - EXPIRY_MARGIN_MS) {
        end('expirada');
        return null;
      }
      return current.token;
    },
    save(token, expiresInSeconds) {
      const session: StoredSession = { token, expiresAt: now() + expiresInSeconds * 1000 };
      storage.setItem(STORAGE_KEY, JSON.stringify(session));
    },
    clear() {
      if (peek()) end('cerrada');
    },
    expire,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Almacenamiento en memoria: la sesión funciona pero no sobrevive a la recarga. */
export function createMemoryStorage(): KeyValueStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

// Si sessionStorage no está disponible (navegación privada estricta), se usa memoria.
function browserSessionStorage(): KeyValueStorage {
  try {
    const storage = window.sessionStorage;
    storage.setItem(`${STORAGE_KEY}-probe`, '1');
    storage.removeItem(`${STORAGE_KEY}-probe`);
    return storage;
  } catch {
    return createMemoryStorage();
  }
}

export const sessionStore = createSessionStore(browserSessionStorage());
