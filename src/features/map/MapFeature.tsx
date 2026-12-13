import { Suspense, lazy, type ComponentProps } from 'react';
import { SceneErrorBoundary } from '../destination-network/SceneErrorBoundary';

const MapView = lazy(() => import('./MapView'));

type MapFeatureProps = ComponentProps<typeof MapView>;

/** Lazy maplibre map + error boundary + suspense. */
export function MapFeature(props: MapFeatureProps) {
  const fallback = (
    <div className="qc-map qc-map--message" role="status">
      <p>
        No se pudo cargar el mapa. Necesita conexión para OpenFreeMap; no se muestran lugares
        reales.
      </p>
    </div>
  );
  return (
    <SceneErrorBoundary fallback={fallback}>
      <Suspense
        fallback={
          <div className="qc-map qc-map--message" role="status">
            <p>Cargando mapa…</p>
          </div>
        }
      >
        <MapView {...props} />
      </Suspense>
    </SceneErrorBoundary>
  );
}
