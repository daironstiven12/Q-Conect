import { useEffect, useState } from 'react';
import { normalizeError } from '../../../services/api/AppError';
import { toMapPhotos } from '../model/adapters';
import type { MapPlace, MapPhoto } from '../model/types';
import { territorialMapService } from './useTerritorialMapData';

export type PhotosState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; photos: readonly MapPhoto[] }
  | { status: 'error'; message: string };

/**
 * Fotografías del lugar seleccionado. Los perfiles turísticos ya las traen; para los demás
 * nodos se consultan solo al seleccionarlos, para no lanzar una petición por cada lugar.
 */
export function useNodePhotos(place: MapPlace | null): PhotosState {
  const [fetched, setFetched] = useState<{ nodeId: number; state: PhotosState } | null>(null);
  const needsFetch = place !== null && place.destination === null;
  const nodeId = place?.nodeId ?? null;

  useEffect(() => {
    if (!needsFetch || nodeId === null) return;
    const controller = new AbortController();
    territorialMapService.listNodePhotos(nodeId, controller.signal).then(
      (photos) => {
        if (!controller.signal.aborted) {
          setFetched({
            nodeId,
            state: {
              status: 'ready',
              photos: toMapPhotos(photos, territorialMapService.resolveUrl),
            },
          });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setFetched({
            nodeId,
            state: { status: 'error', message: normalizeError(error).message },
          });
      },
    );
    return () => controller.abort();
  }, [needsFetch, nodeId]);

  if (!place) return { status: 'idle' };
  if (!needsFetch) return { status: 'ready', photos: place.photos };
  return fetched?.nodeId === place.nodeId ? fetched.state : { status: 'loading' };
}
