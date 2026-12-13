import { QConectaError } from '../../types';
export { QConectaError } from '../../types';
export function appError(code: string, message: string, fieldErrors?: Record<string, string[]>) { return new QConectaError(code, message, fieldErrors); }
export function normalizeError(err: unknown): { code: string; message: string; fieldErrors?: Record<string, string[]> } {
  if (err instanceof QConectaError) return { code: err.code, message: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof Error) return { code: 'error_desconocido', message: err.message };
  return { code: 'error_desconocido', message: 'Error desconocido.' };
}
