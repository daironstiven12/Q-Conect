import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, MapPin } from 'lucide-react';
import { DestinoPlaceholder } from '../../../components/common/DestinoPlaceholder';
import { CategoryIcon } from '../../territorial-map/components/categoryVisuals';
import { MAP_STATUS_LABELS, type DestinoCardData } from '../destinosCatalog';

interface Props {
  card: DestinoCardData;
  index: number;
  onOpen: (card: DestinoCardData) => void;
}

/**
 * Tarjeta de destino. El título (extendido sobre la tarjeta) abre la ventana de detalle;
 * la flecha enlaza al mapa, que centra el nodo por su id real (`?nodo=<id>`).
 * Sin fotografía, o si la imagen no carga, se muestra la ilustración de la categoría.
 */
export function DestinoCard({ card, index, onOpen }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = card.imageSrc && card.imageSrc !== failedSrc ? card.imageSrc : null;
  const located = card.mapStatus !== 'sin-ubicacion';

  return (
    <article className="dz-card" style={{ animationDelay: `${Math.min(index, 11) * 45}ms` }}>
      <div className="dz-card__media">
        {src ? (
          <img src={src} alt="" loading="lazy" decoding="async" width={480} height={300} onError={() => setFailedSrc(src)} />
        ) : (
          <DestinoPlaceholder category={card.illustration} name={card.nombre} label={card.imageSrc ? 'Imagen no disponible' : 'Sin fotografía registrada'} />
        )}
        <span className="dz-card__place">
          <MapPin size={13} aria-hidden="true" />
          {card.municipio ?? 'Municipio sin registrar'}
        </span>
      </div>

      <div className="dz-card__body">
        <h2 className="dz-card__title">
          <button type="button" className="dz-card__open" onClick={() => onOpen(card)}>
            {card.nombre}
          </button>
        </h2>
        <div className="dz-card__meta">
          <span className="dz-card__cat">
            <CategoryIcon code={card.categoryCode} size={15} />
            {card.categoryLabel}
          </span>
          <span className={`dz-status dz-status--${card.mapStatus}`}>{MAP_STATUS_LABELS[card.mapStatus]}</span>
        </div>
        <p className="dz-card__text">{card.descripcion ?? 'Sin descripción registrada.'}</p>
        <Link
          className="dz-card__go"
          to={card.mapHref}
          aria-label={`Ver ${card.nombre} en el mapa${located ? '' : ' (sin coordenadas registradas)'}`}
          title="Ver en el mapa"
        >
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
