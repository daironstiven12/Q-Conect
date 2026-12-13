import { Suspense, lazy, type ComponentProps } from 'react';
import { SceneErrorBoundary } from '../../destination-network/SceneErrorBoundary';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';

const TerritorialMapCanvas = lazy(() => import('./TerritorialMapCanvas'));

type TerritorialMapProps = ComponentProps<typeof TerritorialMapCanvas>;

function MapMessage({ text, className }: { text: string; className?: string }) {
  return (
    <div className={`qc-map qc-map--message ${className ?? ''}`} role="status">
      <p>{text}</p>
    </div>
  );
}

/** Carga diferida de MapLibre. Si el mapa base falla, la lista de lugares sigue disponible. */
export function TerritorialMap(props: TerritorialMapProps) {
  const online = useOnlineStatus();
  if (!online) {
    return (
      <MapMessage
        className={props.className}
        text="Sin conexión: el mapa base necesita internet (OpenFreeMap)."
      />
    );
  }
  return (
    <SceneErrorBoundary
      fallback={
        <MapMessage
          className={props.className}
          text="No se pudo mostrar el mapa en este navegador. La lista de lugares sigue disponible."
        />
      }
    >
      <Suspense fallback={<MapMessage className={props.className} text="Cargando mapa…" />}>
        <TerritorialMapCanvas {...props} />
      </Suspense>
    </SceneErrorBoundary>
  );
}
