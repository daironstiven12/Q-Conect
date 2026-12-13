import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { MapPin, X } from 'lucide-react';
import type { MunicipalityDto, TouristDestinationDto } from '../territorial-map/api/schemas.ts';
import { destinationsService, detailHref, illustrationKey, mapHref, orderedPhotos } from './api';
import { CompartirDestino, DestinoGallery, ReportarDatoIncorrecto } from './DestinoGallery';
import { DestinoFacts } from './DestinoFacts';

/**
 * Ventana de detalle de un destino real, con el mismo formato que la ventana de la página de
 * Inicio. Muestra solo lo que devuelve el backend; «Ver ficha completa» abre /destinos/:id.
 */
export function DestinoPanel({ destino, municipios, onClose }: { destino: TouristDestinationDto | null; municipios?: readonly MunicipalityDto[]; onClose: () => void }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!destino) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [destino, onClose]);

  if (!destino) return null;
  const nombre = destino.node.name;
  const images = orderedPhotos(destino.photos).map((p) => destinationsService.photoUrl(p));

  return (
    <div className="dc__overlay" role="dialog" aria-modal="true" aria-labelledby="dc-panel-title" onClick={onClose}>
      <div className="dc__panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="dc__close" onClick={onClose} aria-label="Cerrar">
          <X size={20} aria-hidden="true" />
        </button>

        <DestinoGallery images={images} name={nombre} category={illustrationKey(destino.category.code)} placeholderLabel="Sin fotografías registradas" />

        <h3 id="dc-panel-title">{nombre}</h3>
        <p className="dc__panel-cat">{destino.category.name}</p>
        {destino.description && <p className="dc__reseña">{destino.description}</p>}
        <span className={`qc-verify qc-verify--${destino.verification_status.code}`} aria-label="Estado de verificación">
          {destino.verification_status.name}
        </span>

        <DestinoFacts destino={destino} municipios={municipios} />

        <CompartirDestino title={nombre} url={`${window.location.origin}${detailHref(destino)}`} />
        <ReportarDatoIncorrecto destinoNombre={nombre} />

        <div className="dc__panel-actions">
          <button
            type="button"
            className="btn qc-btn-primary"
            onClick={() => {
              onClose();
              navigate(mapHref(destino));
            }}
          >
            <MapPin size={16} aria-hidden="true" /> Ver en el mapa
          </button>
          <Link className="btn qc-btn-secondary" to={detailHref(destino)} onClick={onClose}>
            Ver ficha completa
          </Link>
        </div>
      </div>
    </div>
  );
}
