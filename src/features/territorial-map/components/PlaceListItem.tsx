import { useState } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';
import type { MapPlace } from '../model/types';
import { PlaceIcon } from './categoryVisuals';
import { LOCATION_LABELS, NO_DATA, kindLabel } from './labels';

interface PlaceListItemProps {
  place: MapPlace;
  selected: boolean;
  onPick: (nodeId: number) => void;
}

/** Elemento del listado: miniatura (o icono de categoría), nombre, municipio y categoría. */
export function PlaceListItem({ place, selected, onPick }: PlaceListItemProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = place.photos.find((item) => item.url !== failedUrl) ?? null;
  return (
    <li>
      <button
        type="button"
        id={`map-card-${place.nodeId}`}
        aria-current={selected ? 'true' : undefined}
        className={`qc-tlist-item${selected ? ' is-active' : ''}`}
        onClick={() => onPick(place.nodeId)}
      >
        <span className={`qc-tlist-item__thumb${photo ? '' : ' qc-tlist-item__thumb--icon'}`}>
          {photo ? (
            <img src={photo.url} alt="" loading="lazy" onError={() => setFailedUrl(photo.url)} />
          ) : (
            <PlaceIcon place={place} size={22} strokeWidth={1.9} />
          )}
        </span>
        <span className="qc-tlist-item__body">
          <span className="qc-tlist-item__name">{place.name}</span>
          <span className="qc-tlist-item__muni">
            <MapPin size={12} aria-hidden="true" /> {place.municipalityName ?? NO_DATA}
          </span>
          <span className="qc-tlist-item__meta">
            <span className="qc-tlist-item__chip">
              <PlaceIcon place={place} size={11} />
              {place.destination ? place.destination.category.name : kindLabel(place)}
            </span>
            {place.locationStatus !== 'valid' && (
              <span className="qc-tlist-item__nolocation">
                {LOCATION_LABELS[place.locationStatus]}
              </span>
            )}
          </span>
        </span>
        <ChevronRight size={18} className="qc-tlist-item__go" aria-hidden="true" />
      </button>
    </li>
  );
}
