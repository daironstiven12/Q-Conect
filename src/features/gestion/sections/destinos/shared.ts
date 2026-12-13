import { useEffect, useState } from 'react';
import { useAuth } from '../../../auth/AuthProvider';
import { permisosDestinos, type PermisosDestinos } from './permisosDestinos';
import { toUiError } from '../../../destinations/api';
import { GestionError } from '../../data/store';

export type { PermisosDestinos };

/** Permisos de Destinos del usuario con sesión (ver permisosDestinos). */
export function usePermisosDestinos(): PermisosDestinos {
  return permisosDestinos(useAuth().user);
}

/**
 * Ejecuta una operación del backend y convierte su error en GestionError, que los
 * formularios y el diálogo de confirmación del módulo ya saben mostrar.
 */
export async function conErrores<T>(operacion: () => Promise<T>, campo409?: string): Promise<T> {
  try {
    return await operacion();
  } catch (error) {
    const ui = toUiError(error);
    const fieldErrors = { ...ui.fieldErrors };
    if (campo409 && ui.status === 409) {
      // El detalle va junto al campo; arriba solo se avisa, para no repetir el mensaje.
      fieldErrors[campo409] = ui.message;
      throw new GestionError('Revisa los campos marcados.', fieldErrors);
    }
    throw new GestionError(ui.message, fieldErrors);
  }
}

/** Valor que se actualiza tras una pausa (búsqueda mientras se escribe). */
export function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}
