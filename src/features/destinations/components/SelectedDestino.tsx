import { Info, LocateFixed, X } from 'lucide-react';
import { CATEGORIA_LABELS, SIN_DATO_REGISTRADO, markerLngLat, type Destination } from '../../../mocks/destinos';
import { CATEGORY_ICONS } from './categoryIcons';

interface Props {
  node: Destination;
  onOpen: () => void;
  onClear: () => void;
}

/** Map side panel: which node is selected (deep link from Destinos) and whether it has a marker. */
export function SelectedDestino({ node, onOpen, onClear }: Props) {
  const Icon = CATEGORY_ICONS[node.category];
  const onMap = Boolean(markerLngLat(node));
  return (
    <section className="qc-selected" aria-label="Destino seleccionado">
      <div className="qc-selected__head">
        <span className="qc-selected__eyebrow">
          <LocateFixed size={14} aria-hidden="true" /> Destino seleccionado
        </span>
        <button type="button" className="qc-selected__close" onClick={onClear} aria-label="Quitar selección">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="qc-selected__name">{node.name}</p>
      <p className="qc-selected__meta">
        <Icon size={14} aria-hidden="true" /> {CATEGORIA_LABELS[node.category]}
        {node.municipio && node.municipio !== SIN_DATO_REGISTRADO ? ` · ${node.municipio}` : ''}
      </p>
      {!onMap && (
        <p className="qc-selected__note">
          <Info size={14} aria-hidden="true" /> Este destino aún no tiene ubicación verificada, por eso no aparece como marcador en el mapa.
        </p>
      )}
      <button type="button" className="qc-selected__open" onClick={onOpen}>
        Ver ficha del destino
      </button>
    </section>
  );
}
