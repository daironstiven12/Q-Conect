import { createHttpClient } from './httpClient.ts';
import { sessionStore } from './sessionStore.ts';

const DEFAULT_TIMEOUT_MS = 12_000;

/**
 * Cliente compartido del backend de Q-Conecta.
 * VITE_API_URL vacío o ausente usa el mismo origen; en desarrollo Vite reenvía /api al backend.
 * Envía el token de la sesión y la descarta si el backend lo rechaza con 401.
 */
export const apiClient = createHttpClient({
  baseUrl: import.meta.env.VITE_API_URL ?? '',
  timeoutMs: Number(import.meta.env.VITE_API_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
  getAccessToken: () => sessionStore.token(),
  onUnauthorized: (token) => sessionStore.expire(token),
});
