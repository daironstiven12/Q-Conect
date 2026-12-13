import { HttpError } from '../../../services/api/httpClient.ts';

/** Error ya traducido para la interfaz: mensaje general y errores por campo del formulario. */
export interface UiError {
  message: string;
  fieldErrors: Record<string, string>;
  /** La petición se canceló (cambio de filtro o cierre): no se muestra nada. */
  cancelled: boolean;
  status: number | null;
}

/** Campo del backend → clave del formulario del frontend. */
const FIELD_KEYS: Readonly<Record<string, string>> = {
  node_id: 'nodoId',
  category_id: 'categoria',
  description: 'descripcion',
  additional_observations: 'observaciones',
  verification_status_id: 'estado',
  verification_notes: 'notas',
  file: 'archivo',
  is_primary: 'principal',
};

/** Mensajes en español por campo (el backend devuelve los de validación en inglés). */
const FIELD_MESSAGES: Readonly<Record<string, string>> = {
  nodoId: 'Selecciona un nodo válido.',
  categoria: 'Selecciona una categoría válida.',
  descripcion: 'El texto no es válido: no puede estar vacío ni superar el máximo permitido.',
  observaciones: 'El texto no es válido: no puede estar vacío ni superar el máximo permitido.',
  estado: 'Selecciona un resultado válido.',
  notas: 'El texto no es válido: no puede estar vacío ni superar el máximo permitido.',
  archivo: 'Selecciona un archivo de imagen válido.',
};

/**
 * Traduce un error del cliente HTTP. Se conserva el mensaje del backend cuando explica el
 * caso (400, 403, 404, 409, 413, 415, 429); los fallos técnicos usan un texto fijo.
 */
export function toUiError(error: unknown): UiError {
  if (!(error instanceof HttpError)) {
    return { message: 'Ocurrió un error inesperado. Inténtalo de nuevo.', fieldErrors: {}, cancelled: false, status: null };
  }
  const base = { fieldErrors: {} as Record<string, string>, cancelled: false, status: error.status };
  switch (error.code) {
    case 'solicitud_cancelada':
      return { ...base, message: '', cancelled: true };
    case 'red_no_disponible':
      return { ...base, message: 'No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.' };
    case 'tiempo_agotado':
      return { ...base, message: 'El servidor tardó demasiado en responder. Inténtalo de nuevo.' };
    case 'no_autenticado':
      return { ...base, message: 'Tu sesión no es válida o caducó. Inicia sesión de nuevo.' };
    case 'error_servidor':
      return { ...base, message: 'El servidor no pudo completar la solicitud. Inténtalo más tarde.' };
    case 'respuesta_invalida':
    case 'respuesta_vacia':
      return { ...base, message: 'La respuesta del servidor no tiene el formato esperado.' };
    case 'sin_permiso':
      return { ...base, message: error.message || 'No tienes permiso para realizar esta acción.' };
    case 'datos_invalidos':
      if (error.status === 422) {
        const fieldErrors: Record<string, string> = {};
        for (const field of Object.keys(error.fieldErrors ?? {})) {
          const key = FIELD_KEYS[field];
          if (key) fieldErrors[key] = FIELD_MESSAGES[key] ?? 'Valor no válido.';
        }
        const known = Object.keys(fieldErrors).length > 0;
        return { ...base, fieldErrors, message: known ? 'Revisa los campos marcados.' : 'Los datos enviados no son válidos.' };
      }
      return { ...base, message: error.message || 'Los datos enviados no son válidos.' };
    default:
      return { ...base, message: error.message || 'No se pudo completar la solicitud.' };
  }
}
