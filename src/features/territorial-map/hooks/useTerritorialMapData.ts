import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../../../services/api';
import { normalizeError } from '../../../services/api/AppError';
import { createTerritorialMapService } from '../api/territorialMapService';
import type { CatalogItemDto, MunicipalityDto } from '../api/schemas';
import { SURROUNDINGS_RADIUS_KM } from '../config';
import { buildPlaces, toMapConnection, toReferenceMunicipality } from '../model/adapters';
import { explorationZone } from '../model/geography';
import type { MapConnection, MapPlace, ReferenceMunicipality } from '../model/types';

export const territorialMapService = createTerritorialMapService(apiClient);

/** Tras este tiempo de carga el panel avisa que el servidor está tardando. */
const SLOW_NOTICE_MS = 5_000;

export interface TerritorialMapData {
  municipalities: ReferenceMunicipality[];
  reference: ReferenceMunicipality;
  /** Todos los lugares del sistema; la zona marca los de Quibdó y sus alrededores. */
  places: MapPlace[];
  zone: ReadonlySet<number>;
  categories: CatalogItemDto[];
  loadedAt: Date;
}

/** Etapa de la carga inicial: primero los catálogos, después los lugares. */
export type LoadingStage = 'catalogs' | 'places';

export type TerritorialMapState =
  | { status: 'loading'; stage: LoadingStage; slow: boolean }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: TerritorialMapData };

/** Las conexiones se cargan después de presentar el mapa y no lo bloquean. */
export type ConnectionsState =
  | { status: 'waiting' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: MapConnection[] };

type Keyed<T> = { key: string; value: T };

function findReference(
  municipalities: MunicipalityDto[],
  divipolaCode: string,
): MunicipalityDto | undefined {
  return municipalities.find((item) => item.divipola_code === divipolaCode);
}

/**
 * Ejecuta `task` en el siguiente ciclo y la cancela al desmontar. En desarrollo,
 * StrictMode monta, desmonta y vuelve a montar: así la primera ejecución se descarta
 * antes de enviar solicitudes, en lugar de llegar al backend y abortarse después.
 */
function startDeferred(task: (signal: AbortSignal) => void): () => void {
  const controller = new AbortController();
  const timer = setTimeout(() => task(controller.signal), 0);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}

/**
 * Carga el mapa por etapas, con dos solicitudes simultáneas como máximo para no obligar
 * al backend a abrir varias conexiones a la vez: municipios y categorías, después nodos
 * y destinos. Las conexiones se piden cuando el mapa ya se muestra.
 */
export function useTerritorialMapData(divipolaCode: string) {
  const [attempt, setAttempt] = useState(0);
  const [connectionsAttempt, setConnectionsAttempt] = useState(0);
  // Cada resultado se guarda con la clave de su carga: si la clave cambió, se está cargando.
  const requestKey = `${divipolaCode}:${attempt}`;
  const [result, setResult] = useState<Keyed<TerritorialMapState> | null>(null);
  const [progress, setProgress] = useState<Keyed<{ stage: LoadingStage; slow: boolean }> | null>(
    null,
  );
  const [connections, setConnections] = useState<Keyed<ConnectionsState> | null>(null);

  useEffect(() => {
    const service = territorialMapService;
    const report = (
      signal: AbortSignal,
      patch: Partial<{ stage: LoadingStage; slow: boolean }>,
    ) => {
      if (signal.aborted) return;
      setProgress((current) => ({
        key: requestKey,
        value: {
          ...(current?.key === requestKey ? current.value : { stage: 'catalogs', slow: false }),
          ...patch,
        },
      }));
    };

    async function load(signal: AbortSignal): Promise<TerritorialMapData> {
      const [municipalities, categories] = await Promise.all([
        service.listMunicipalities(signal),
        service.listDestinationCategories(signal),
      ]);
      const reference = findReference(municipalities, divipolaCode);
      if (!reference)
        throw new Error(`El backend no tiene el municipio con código DIVIPOLA ${divipolaCode}.`);
      report(signal, { stage: 'places' });
      const [nodes, destinations] = await Promise.all([
        service.listNodes(undefined, signal),
        service.listTouristDestinations(undefined, signal),
      ]);
      const places = buildPlaces(municipalities, nodes, destinations, service.resolveUrl);
      return {
        municipalities: municipalities
          .map(toReferenceMunicipality)
          .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        reference: toReferenceMunicipality(reference),
        places,
        zone: explorationZone(places, reference.id, SURROUNDINGS_RADIUS_KM),
        categories,
        loadedAt: new Date(),
      };
    }

    let slowTimer: ReturnType<typeof setTimeout> | undefined;
    const cancel = startDeferred((signal) => {
      slowTimer = setTimeout(() => report(signal, { slow: true }), SLOW_NOTICE_MS);
      load(signal)
        .then(
          (data): TerritorialMapState => ({ status: 'ready', data }),
          (error: unknown): TerritorialMapState => ({
            status: 'error',
            message: normalizeError(error).message,
          }),
        )
        .then((state) => {
          clearTimeout(slowTimer);
          if (!signal.aborted) setResult({ key: requestKey, value: state });
        });
    });
    return () => {
      clearTimeout(slowTimer);
      cancel();
    };
  }, [divipolaCode, requestKey]);

  const placesReady = result?.key === requestKey && result.value.status === 'ready';
  const connectionsKey = placesReady ? `${requestKey}:${connectionsAttempt}` : null;

  useEffect(() => {
    if (connectionsKey === null) return;
    return startDeferred((signal) => {
      territorialMapService.listConnections(undefined, signal).then(
        (items) => {
          if (signal.aborted) return;
          setConnections({
            key: connectionsKey,
            value: { status: 'ready', items: items.map(toMapConnection) },
          });
        },
        (error: unknown) => {
          if (signal.aborted) return;
          setConnections({
            key: connectionsKey,
            value: { status: 'error', message: normalizeError(error).message },
          });
        },
      );
    });
  }, [connectionsKey]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const retryConnections = useCallback(() => setConnectionsAttempt((value) => value + 1), []);

  const loading =
    progress?.key === requestKey ? progress.value : { stage: 'catalogs', slow: false };
  const state: TerritorialMapState =
    result?.key === requestKey
      ? result.value
      : { status: 'loading', stage: loading.stage as LoadingStage, slow: loading.slow };
  const connectionsState: ConnectionsState =
    connectionsKey === null
      ? { status: 'waiting' }
      : connections?.key === connectionsKey
        ? connections.value
        : { status: 'loading' };
  return { state, retry, connections: connectionsState, retryConnections };
}
