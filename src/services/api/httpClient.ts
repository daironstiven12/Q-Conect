import type { z } from 'zod';
import { QConectaError } from '../../types/index.ts';

/** Códigos de error del cliente HTTP; la interfaz decide el mensaje según el código. */
export type HttpErrorCode =
  | 'red_no_disponible'
  | 'tiempo_agotado'
  | 'solicitud_cancelada'
  | 'datos_invalidos'
  | 'no_autenticado'
  | 'sin_permiso'
  | 'no_encontrado'
  | 'conflicto'
  | 'demasiadas_solicitudes'
  | 'error_servidor'
  | 'respuesta_http'
  | 'respuesta_vacia'
  | 'respuesta_invalida';

export class HttpError extends QConectaError {
  readonly status: number | null;

  constructor(
    code: HttpErrorCode,
    message: string,
    status: number | null = null,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(code, message, fieldErrors);
    this.name = 'HttpError';
    this.status = status;
  }
}

export type QueryValue = string | number | boolean | null | undefined;
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface SendOptions {
  query?: Record<string, QueryValue>;
  /** Objeto que se envía como JSON, o FormData para archivos. */
  body?: unknown;
  signal?: AbortSignal;
  /** false: no envía el token aunque exista (inicio de sesión, registro, recuperación). */
  auth?: boolean;
}

export interface RequestOptions<T> extends SendOptions {
  /** Esquema que valida la respuesta antes de entregarla tipada. */
  schema: z.ZodType<T>;
}

export type GetOptions<T> = Omit<RequestOptions<T>, 'body'>;

export interface HttpClient {
  readonly baseUrl: string;
  get<T>(path: string, options: GetOptions<T>): Promise<T>;
  /** Solicitud con respuesta JSON validada por `schema`. */
  request<T>(method: HttpMethod, path: string, options: RequestOptions<T>): Promise<T>;
  /** Solicitud cuya respuesta no se lee (p. ej. 204 No Content). */
  send(method: HttpMethod, path: string, options?: SendOptions): Promise<void>;
  /** Convierte una ruta relativa del backend (p. ej. la de una fotografía) en URL utilizable. */
  resolveUrl(path: string): string;
}

export interface HttpClientConfig {
  /** Vacío: mismo origen que el frontend (en desarrollo, el proxy de Vite). */
  baseUrl: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
  /** Token de acceso vigente; se envía como Authorization: Bearer. */
  getAccessToken?: () => string | null;
  /** Se llama cuando el backend rechaza con 401 el token enviado. */
  onUnauthorized?: (token: string) => void;
}

const STATUS_CODES: Record<number, HttpErrorCode> = {
  400: 'datos_invalidos',
  401: 'no_autenticado',
  403: 'sin_permiso',
  404: 'no_encontrado',
  409: 'conflicto',
  422: 'datos_invalidos',
  429: 'demasiadas_solicitudes',
};

export function errorCodeForStatus(status: number): HttpErrorCode {
  return STATUS_CODES[status] ?? (status >= 500 ? 'error_servidor' : 'respuesta_http');
}

/**
 * Cliente único del backend. No usa cookies: la sesión viaja solo en la cabecera
 * Authorization. Toda respuesta se valida con su esquema; un contrato distinto es un error.
 */
export function createHttpClient({
  baseUrl,
  timeoutMs,
  fetchImpl,
  getAccessToken,
  onUnauthorized,
}: HttpClientConfig): HttpClient {
  const base = baseUrl.replace(/\/+$/, '');
  const doFetch =
    fetchImpl ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));

  function resolveUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) return path;
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  async function perform(method: HttpMethod, path: string, options: SendOptions): Promise<Response> {
    const { query, body, signal, auth = true } = options;
    const url = resolveUrl(path) + buildQueryString(query);
    const headers = new Headers({ Accept: 'application/json' });
    const token = auth ? (getAccessToken?.() ?? null) : null;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    let payload: BodyInit | undefined;
    if (body instanceof FormData) {
      payload = body; // El navegador fija el Content-Type con su separador.
    } else if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
      payload = JSON.stringify(body);
    }

    // El temporizador y la señal externa cancelan la misma petición.
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const forwardAbort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener('abort', forwardAbort, { once: true });

    let response: Response;
    try {
      response = await doFetch(url, {
        method,
        headers,
        body: payload,
        credentials: 'omit',
        signal: controller.signal,
      });
    } catch (error) {
      if (timedOut)
        throw new HttpError('tiempo_agotado', 'El servidor tardó demasiado en responder.');
      if (signal?.aborted) throw new HttpError('solicitud_cancelada', 'La solicitud se canceló.');
      throw new HttpError(
        'red_no_disponible',
        error instanceof Error
          ? `No se pudo conectar con el servidor: ${error.message}`
          : 'No se pudo conectar con el servidor.',
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', forwardAbort);
    }

    if (!response.ok) {
      // Solo un token enviado y rechazado cierra la sesión; un 401 de login no.
      if (response.status === 401 && token) onUnauthorized?.(token);
      const { message, fieldErrors } = await errorDetail(response);
      throw new HttpError(errorCodeForStatus(response.status), message, response.status, fieldErrors);
    }
    return response;
  }

  async function request<T>(
    method: HttpMethod,
    path: string,
    { schema, ...options }: RequestOptions<T>,
  ): Promise<T> {
    const response = await perform(method, path, options);
    const text = await response.text();
    if (!text.trim())
      throw new HttpError(
        'respuesta_vacia',
        'El servidor respondió sin contenido.',
        response.status,
      );

    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new HttpError(
        'respuesta_invalida',
        'La respuesta del servidor no es JSON válido.',
        response.status,
      );
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue ? issue.path.join('.') || 'raíz' : 'raíz';
      throw new HttpError(
        'respuesta_invalida',
        `La respuesta no tiene la estructura esperada (${where}).`,
        response.status,
      );
    }
    return parsed.data;
  }

  return {
    baseUrl: base,
    get: (path, options) => request('GET', path, options),
    request,
    async send(method, path, options = {}) {
      await perform(method, path, options);
    },
    resolveUrl,
  };
}

export function buildQueryString(query?: Record<string, QueryValue>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    params.append(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

/**
 * El backend responde {"detail": "mensaje"} o, en validación (422), {"detail": [{loc, msg}]}.
 * Los errores de validación se agrupan por el último segmento de `loc` (el campo).
 */
async function errorDetail(
  response: Response,
): Promise<{ message: string; fieldErrors?: Record<string, string[]> }> {
  const fallback = `El servidor respondió con el estado ${response.status}.`;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { message: fallback };
  }
  if (!body || typeof body !== 'object' || !('detail' in body)) return { message: fallback };
  const { detail } = body;
  if (typeof detail === 'string') return { message: detail };
  if (!Array.isArray(detail)) return { message: fallback };

  const fieldErrors: Record<string, string[]> = {};
  for (const item of detail) {
    if (!item || typeof item !== 'object' || !('msg' in item) || typeof item.msg !== 'string')
      continue;
    const loc = 'loc' in item && Array.isArray(item.loc) ? item.loc : [];
    const last = loc.length ? loc[loc.length - 1] : undefined;
    const field = typeof last === 'string' || typeof last === 'number' ? String(last) : 'body';
    (fieldErrors[field] ??= []).push(item.msg);
  }
  const fields = Object.keys(fieldErrors);
  return fields.length
    ? { message: 'Revisa los datos enviados.', fieldErrors }
    : { message: fallback };
}
