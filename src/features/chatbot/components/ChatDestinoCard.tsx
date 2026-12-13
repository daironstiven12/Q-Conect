import { Link } from 'react-router';
import { ChevronRight, MapPin } from 'lucide-react';
import { CATEGORIA_LABELS, SIN_DATO_REGISTRADO, cardImage, type Destination } from '../../../mocks/destinos';
import { DestinoPlaceholder } from '../../../components/common/DestinoPlaceholder';

/** Compact destination card for a node the answer links to (data from mocks/destinos only). */
export function ChatDestinoCard({ node, onNavigate }: { node: Destination; onNavigate: () => void }) {
  const img = cardImage(node);
  const municipio = node.municipio && node.municipio !== SIN_DATO_REGISTRADO ? node.municipio : null;
  return (
    <Link className="qcb-dest" to={`/destinos/${node.id}`} onClick={onNavigate}>
      <span className="qcb-dest__media">
        {img.src ? <img src={img.src} alt="" loading="lazy" decoding="async" /> : <DestinoPlaceholder category={node.category} />}
      </span>
      <span className="qcb-dest__body">
        <span className="qcb-dest__name">{node.name}</span>
        <span className="qcb-dest__meta">
          {CATEGORIA_LABELS[node.category]}
          {municipio && (
            <>
              {' · '}
              <MapPin size={12} aria-hidden="true" /> {municipio}
            </>
          )}
        </span>
      </span>
      <ChevronRight size={18} aria-hidden="true" className="qcb-dest__go" />
    </Link>
  );
}
