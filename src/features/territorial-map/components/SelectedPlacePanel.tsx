import { useState } from 'react';
import { X } from 'lucide-react';
import { useNodePhotos } from '../hooks/useNodePhotos';
import type { MapPhoto, MapPlace } from '../model/types';
import { LOCATION_LABELS, NO_DATA, kindLabel } from './labels';

interface SelectedPlacePanelProps {
  place: MapPlace;
  onClear: () => void;
}

/** Ficha del lugar seleccionado con los datos reales que haya; lo ausente se indica, no se rellena. */
export function SelectedPlacePanel({ place, onClear }: SelectedPlacePanelProps) {
  const photos = useNodePhotos(place);
  const { destination } = place;
  return (
    <section className="qc-tmap-selected" aria-labelledby="qc-tmap-selected-title">
      <div className="qc-tmap-selected__head">
        <div>
          <span className="qc-tmap-selected__kind">{kindLabel(place)}</span>
          <h2 id="qc-tmap-selected-title" className="qc-tmap-selected__title">
            {place.name}
          </h2>
        </div>
        <button
          type="button"
          className="qc-tmap-selected__close"
          onClick={onClear}
          aria-label="Quitar selección"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {photos.status === 'loading' && (
        <p className="qc-tmap-note" role="status">
          Buscando fotografías…
        </p>
      )}
      {photos.status === 'error' && (
        <p className="qc-tmap-note">No se pudieron consultar las fotografías: {photos.message}</p>
      )}
      {photos.status === 'ready' && <PhotoStrip photos={photos.photos} placeName={place.name} />}

      <dl className="qc-tmap-facts">
        <Fact label="Municipio" value={place.municipalityName} />
        {destination && <Fact label="Categoría turística" value={destination.category.name} />}
        {destination && (
          <Fact label="Estado de verificación" value={destination.verification.name} />
        )}
        <Fact label="Ubicación" value={LOCATION_LABELS[place.locationStatus]} />
        <Fact label="Referencia de ubicación" value={place.locationReference} />
      </dl>
      {destination?.description && (
        <p className="qc-tmap-selected__text">{destination.description}</p>
      )}
      {destination?.observations && (
        <p className="qc-tmap-selected__text qc-tmap-note">{destination.observations}</p>
      )}
      {!destination && place.kind !== 'municipality' && (
        <p className="qc-tmap-note">Este lugar no tiene perfil turístico registrado.</p>
      )}
      {place.locationStatus !== 'valid' && (
        <p className="qc-tmap-note">
          No aparece en el mapa hasta que se registren coordenadas válidas.
        </p>
      )}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value?.trim() ? value : NO_DATA}</dd>
    </>
  );
}

function PhotoStrip({ photos, placeName }: { photos: readonly MapPhoto[]; placeName: string }) {
  const [failed, setFailed] = useState<ReadonlySet<number>>(new Set());
  const visible = photos.filter((photo) => !failed.has(photo.id));
  if (photos.length === 0) return <p className="qc-tmap-note">Sin fotografías registradas.</p>;
  return (
    <>
      {visible.length > 0 && (
        <div className="qc-tmap-photos">
          {visible.map((photo) => (
            <img
              key={photo.id}
              src={photo.url}
              alt={photo.description ?? `Fotografía de ${placeName}`}
              loading="lazy"
              onError={() => setFailed((current) => new Set(current).add(photo.id))}
            />
          ))}
        </div>
      )}
      {failed.size > 0 && (
        <p className="qc-tmap-note">{failed.size} fotografía(s) no se pudieron cargar.</p>
      )}
    </>
  );
}
