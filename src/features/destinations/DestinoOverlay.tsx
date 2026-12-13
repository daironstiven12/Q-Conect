import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { MapPin, X } from 'lucide-react';
import { MapFeature } from '../map/MapFeature';
import { cardImage, CATEGORIA_LABELS, SIN_DATO_REGISTRADO, VERIFICACION_LABELS, type Destination, type EstadoVerificacion } from '../../mocks/destinos';
import { CompartirDestino, DestinoGallery, ReportarDatoIncorrecto } from './DestinoGallery';

/** Content model for the overlay; Quibdó center is also openable. */
export type OverlayNode =
  | Destination
  | {
      id: string;
      name: string;
      category: 'Ciudad';
      reseña: string;
      photoDir: string;
      hasPhoto: boolean;
      photo?: string | null;
      hasVideo: boolean;
      sources: readonly string[];
      locationNote: string;
      kind: 'center';
    };

interface DestinoOverlayProps {
  node: OverlayNode | null;
  onClose: () => void;
}

/**
 * Large overlay window. Click any node/card (incl. Quibdó).
 * cover photo, reseña, gallery, video if any, "Ver en el mapa".
 * NOT a separate page: "ver ficha completa" expands the same window.
 * close X / Escape / click outside. No technical texts; no "por completar";
 * unverified history section simply not shown. Source small at end.
 */
export function DestinoOverlay({ node, onClose }: DestinoOverlayProps) {
  const navigate = useNavigate();
  const [expandedFor, setExpandedFor] = useState<string | null>(null);

  useEffect(() => {
    if (!node) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [node, onClose]);

  if (!node) return null;

  const expanded = expandedFor === node.id;
  const reseña = reseñaOf(node);
  const sources = (node.sources ?? []) as readonly string[];

  return (
    <div
      className="dc__overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dc-panel-title"
      onClick={onClose}
    >
      <div
        className={`dc__panel${expanded ? ' dc__panel--expanded' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="dc__close" onClick={onClose} aria-label="Cerrar">
          <X size={20} aria-hidden="true" />
        </button>

        <DestinoGallery images={photosOf(node)} name={node.name} category={(node as Destination).category} placeholderLabel="Imagen ilustrativa" />

        <h3 id="dc-panel-title">{node.name}</h3>
        <p className="dc__panel-cat">{categoryOf(node)}</p>

        {reseña && <p className="dc__reseña">{reseña}</p>}

        <span className={`qc-verify qc-verify--${verificationOf(node)}`} aria-label="Estado de verificación">{VERIFICACION_LABELS[verificationOf(node)]}</span>
        <p className="dc__sources dc__sources--small">Municipio: {(node as Destination).municipio || SIN_DATO_REGISTRADO} · Departamento: {(node as Destination).departamento || SIN_DATO_REGISTRADO}</p>
        {!hasCoords(node) && <p className="qc-map__notice">Ubicación aproximada</p>}

        {/* minimap with location; no-coordinates nodes stay out of map */}
        <div className="dc__minimap"><MapFeature compact focusId={node.id} className="qc-map--mini" /></div>
        {node.hasVideo && <p className="dc__note">Vídeo disponible.</p>}

        <CompartirDestino title={node.name} url={shareUrlOf(node)} />
        <ReportarDatoIncorrecto destinoNombre={node.name} />

        <div className="dc__panel-actions">
          <button
            type="button"
            className="btn qc-btn-primary"
            onClick={() => {
              onClose();
              navigate(`/mapa-turistico?destino=${node.id}`);
            }}
          >
            <MapPin size={16} aria-hidden="true" /> Ver en el mapa
          </button>
          {!expanded && (
            <button
              type="button"
              className="btn qc-btn-secondary"
              onClick={() => setExpandedFor(node.id)}
            >
              Ver ficha completa
            </button>
          )}
        </div>

        {/* source small at end */}
        {sources.length > 0 && (
          <p className="dc__sources dc__sources--small">
            Fuente:{' '}
            {sources.map((src, i) => (
              <span key={src}>
                {i > 0 ? ' · ' : ''}
                <a href={src} target="_blank" rel="noopener noreferrer">
                  {hostOf(src)}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}

function photoOf(n: OverlayNode): string | null {
  const any = n as Destination & { photo?: string | null };
  if (any.photo) return any.photo;
  // same source as the card
  try {
    return cardImage(n as Destination).src;
  } catch {
    if (n.hasPhoto && n.photoDir) return `${n.photoDir}/cover.webp`;
    return null;
  }
}
function reseñaOf(n: OverlayNode): string {
  return (n as Destination).reseña ?? '';
}
function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}


function verificationOf(n: OverlayNode): EstadoVerificacion {
  const v = (n as Destination).estadoVerificacion ?? (n as Destination).estadoVerificación;
  return v ?? 'pendiente';
}
function categoryOf(n: OverlayNode): string {
  const c = (n as Destination).categoria ?? (n as Destination).category;
  return c && c in CATEGORIA_LABELS ? CATEGORIA_LABELS[c as keyof typeof CATEGORIA_LABELS] : SIN_DATO_REGISTRADO;
}
function photosOf(n: OverlayNode): string[] {
  const d = n as Destination;
  const photos = [...((d.fotos ?? []) as readonly string[])].filter(Boolean);
  const cover = photoOf(n);
  if (cover) return [cover, ...photos.filter((p) => p !== cover)];
  return photos;
}
function hasCoords(n: OverlayNode): boolean { return Boolean((n as Destination).lngLat ?? (n as Destination).coordenadas); }
function shareUrlOf(n: OverlayNode): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/destinos/${n.id}`;
}
