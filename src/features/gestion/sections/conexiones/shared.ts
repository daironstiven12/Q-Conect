import { useAuth } from '../../../auth/AuthProvider';
import { permisosConexiones, type PermisosConexiones } from './permisosConexiones';
import { connectionsService, nodeHint } from '../../../connections/api';
import { useApiQuery } from '../../../destinations/api';
import type { NodeDto } from '../../../territorial-map/api/schemas';
import type { ComboOption } from '../../ui/Combobox';

export type { PermisosConexiones };

/** Permisos de Conexiones del usuario con sesión (ver permisosConexiones). */
export function usePermisosConexiones(): PermisosConexiones {
  return permisosConexiones(useAuth().user);
}

/** Etiqueta corta de cada sentido, con su recorrido. */
export const SENTIDO_CORTO = { FORWARD: 'Ida', REVERSE: 'Regreso' } as const;

/** Nodos activos como opciones de selección: nombre, tipo y municipio para no confundirlos. */
export function nodeOptions(nodes: readonly NodeDto[], exclude?: string): ComboOption[] {
  return [...nodes]
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map((n) => {
      const value = String(n.id);
      const hint = nodeHint(n);
      return value === exclude ? { value, label: n.name, hint: `${hint} · es el origen`, disabled: true } : { value, label: n.name, hint };
    });
}

/**
 * Conexiones activas entre los dos nodos, en cualquier orden (GET /connections con
 * origin_node_id y destination_node_id). El backend admite conexiones paralelas: solo se
 * informa, no se bloquea.
 */
export function useParalelas(origen: string, destino: string, excluir?: number): number | null {
  const listo = Boolean(origen && destino && origen !== destino);
  const contar = (o: string, d: string, signal: AbortSignal) =>
    connectionsService.list({ originNodeId: Number(o), destinationNodeId: Number(d), limit: 2, offset: 0 }, signal).then((p) => p.total - (p.items.some((c) => c.id === excluir) ? 1 : 0));
  const q = useApiQuery(listo ? `gx-paralelas-${origen}-${destino}-${excluir ?? ''}` : null, (signal) =>
    Promise.all([contar(origen, destino, signal), contar(destino, origen, signal)]).then(([a, b]) => a + b),
  );
  return listo ? (q.data ?? null) : null;
}
