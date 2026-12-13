import { useState } from 'react';
import type { MapPlace } from '../model/types';
import { PlaceIcon } from './categoryVisuals';

interface PlaceMarkerProps {
  place: MapPlace;
  selected: boolean;
  /** Extremo de un recorrido consultado desde Quibdó. */
  routeEnd: boolean;
  onSelect: (nodeId: number) => void;
}

/**
 * Marcador flotante circular: la fotografía principal o, si no hay o falla, el icono de la
 * categoría. Se monta dentro del elemento de un maplibregl.Marker mediante un portal.
 */
export function PlaceMarker({ place, selected, routeEnd, onSelect }: PlaceMarkerProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = place.photos.find((item) => item.url !== failedUrl) ?? null;
  const classes = [
    'qc-tmarker',
    photo ? 'qc-tmarker--photo' : 'qc-tmarker--icon',
    place.destination ? '' : 'qc-tmarker--plain',
    selected ? 'is-selected' : '',
    routeEnd ? 'is-route' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(place.nodeId);
      }}
      aria-label={`${place.name}${place.destination ? `, ${place.destination.category.name}` : ''}`}
      aria-pressed={selected}
      title={place.name}
    >
      <span className="qc-tmarker__disc">
        {photo ? (
          <img src={photo.url} alt="" draggable={false} onError={() => setFailedUrl(photo.url)} />
        ) : (
          <PlaceIcon place={place} size={22} strokeWidth={2} />
        )}
      </span>
      {photo && place.destination && (
        <span className="qc-tmarker__badge" aria-hidden="true">
          <PlaceIcon place={place} size={12} strokeWidth={2.4} />
        </span>
      )}
    </button>
  );
}
