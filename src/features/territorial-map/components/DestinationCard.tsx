import { useState } from 'react';
import { ArrowRight, MapPin, RefreshCw, Route, X } from 'lucide-react';
import type { ConnectionsState } from '../hooks/useTerritorialMapData';
import type { ReferenceLeg } from '../model/geography';
import type { MapPlace, TransportLeg } from '../model/types';
import { PlaceIcon } from './categoryVisuals';
import { NO_DATA, kindLabel } from './labels';

interface DestinationCardProps {
  place: MapPlace;
  referenceName: string;
  /** null cuando el lugar ya pertenece al municipio de referencia. */
  legs: readonly ReferenceLeg[] | null;
  /** Estado de la consulta de conexiones, que llega después de presentar el mapa. */
  connectivity: ConnectionsState['status'];
  connectivityError: string | null;
  onRetryConnectivity: () => void;
  routeOpen: boolean;
  onToggleRoute: () => void;
  onDetails: () => void;
  onClose: () => void;
}

/** Tarjeta flotante del lugar seleccionado; se reemplaza al elegir otro, nunca se duplica. */
export function DestinationCard({
  place,
  referenceName,
  legs,
  connectivity,
  connectivityError,
  onRetryConnectivity,
  routeOpen,
  onToggleRoute,
  onDetails,
  onClose,
}: DestinationCardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = place.photos.find((item) => item.url !== failedUrl) ?? null;
  const { destination } = place;

  return (
    <article className="qc-tcard" aria-labelledby="qc-tcard-title">
      <div className={`qc-tcard__media${photo ? '' : ' qc-tcard__media--icon'}`}>
        {photo ? (
          <img
            src={photo.url}
            alt={photo.description ?? `Fotografía de ${place.name}`}
            onError={() => setFailedUrl(photo.url)}
          />
        ) : (
          <PlaceIcon place={place} size={40} strokeWidth={1.6} />
        )}
        <button
          type="button"
          className="qc-tcard__close"
          onClick={onClose}
          aria-label="Cerrar tarjeta"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="qc-tcard__body">
        <span className="qc-tcard__chip">
          <PlaceIcon place={place} size={13} />
          {destination ? destination.category.name : kindLabel(place)}
        </span>
        <h2 id="qc-tcard-title" className="qc-tcard__title">
          {place.name}
        </h2>
        <p className="qc-tcard__muni">
          <MapPin size={14} aria-hidden="true" /> {place.municipalityName ?? NO_DATA}
        </p>
        {destination?.description && <p className="qc-tcard__text">{destination.description}</p>}
        {place.locationStatus !== 'valid' && (
          <p className="qc-tcard__note">Sin coordenadas registradas: no aparece en el mapa.</p>
        )}
        <div className="qc-tcard__actions">
          <button
            type="button"
            className="qc-tcard__btn qc-tcard__btn--primary"
            onClick={onDetails}
          >
            Ver detalles <ArrowRight size={15} aria-hidden="true" />
          </button>
          {legs && (
            <button
              type="button"
              className="qc-tcard__btn"
              onClick={onToggleRoute}
              aria-expanded={routeOpen}
            >
              <Route size={15} aria-hidden="true" /> Cómo llegar desde {referenceName}
            </button>
          )}
        </div>
        {legs && routeOpen && connectivity === 'ready' && (
          <RouteLegs legs={legs} placeName={place.name} referenceName={referenceName} />
        )}
        {legs && routeOpen && (connectivity === 'loading' || connectivity === 'waiting') && (
          <p className="qc-tcard__route-pending" role="status">
            Consultando la información de conectividad…
          </p>
        )}
        {legs && routeOpen && connectivity === 'error' && (
          <div className="qc-tcard__route-empty" role="alert">
            <p>No se pudo consultar la conectividad: {connectivityError}</p>
            <button type="button" className="qc-tcard__btn" onClick={onRetryConnectivity}>
              <RefreshCw size={15} aria-hidden="true" /> Reintentar
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function formatLeg(option: TransportLeg): string {
  const parts = [
    option.distanceKm !== null ? `${option.distanceKm.toLocaleString('es-CO')} km` : null,
    option.timeMinutes !== null ? `${option.timeMinutes} min` : null,
    option.costCop !== null ? `$${option.costCop.toLocaleString('es-CO')} COP` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : 'Distancia, tiempo y costo sin registrar';
}

/** Tramos registrados en el backend. Sin trazado: no se dibuja una ruta geográfica. */
function RouteLegs({
  legs,
  placeName,
  referenceName,
}: {
  legs: readonly ReferenceLeg[];
  placeName: string;
  referenceName: string;
}) {
  if (legs.length === 0) {
    return (
      <p className="qc-tcard__route-empty" role="status">
        Todavía no hay información de conectividad suficiente para llegar a {placeName} desde{' '}
        {referenceName}.
      </p>
    );
  }
  return (
    <div className="qc-tcard__route" role="status">
      <p className="qc-tcard__route-title">Conexiones registradas</p>
      <ul>
        {legs.map((leg) => (
          <li key={`${leg.connectionId}-${leg.direction}`}>
            <strong>
              {leg.fromName} → {placeName}
            </strong>
            {leg.options.map((option) => (
              <span key={option.mode.code} className="qc-tcard__leg">
                {option.mode.name}: {formatLeg(option)}
                {option.availability ? ` · ${option.availability}` : ''}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <p className="qc-tcard__note">
        El backend no guarda el trazado de los recorridos: el mapa marca los extremos, no dibuja el
        camino.
      </p>
    </div>
  );
}
