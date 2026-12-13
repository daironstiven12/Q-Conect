import { createElement } from 'react';
import { Building2, MapPin, type LucideIcon } from 'lucide-react';
import { CATEGORY_ICONS } from '../../destinations/components/categoryIcons';
import type { MapPlace } from '../model/types';

/**
 * Iconos de categoría ya usados en Destinos, indexados por el código del backend.
 * Una categoría nueva sin equivalencia usa el icono genérico de lugar.
 */
const ICONS_BY_BACKEND_CODE: Readonly<Record<string, LucideIcon>> = {
  natural: CATEGORY_ICONS.natural,
  cultural: CATEGORY_ICONS.cultural,
  historical: CATEGORY_ICONS.historica,
  recreational: CATEGORY_ICONS.recreativa,
};

interface GlyphProps {
  size: number;
  strokeWidth?: number;
}

/** Icono de una categoría turística del backend. */
export function CategoryIcon({ code, ...props }: GlyphProps & { code: string | null }) {
  const icon = (code && ICONS_BY_BACKEND_CODE[code]) || MapPin;
  return createElement(icon, { ...props, 'aria-hidden': true });
}

/** Icono del lugar: su categoría turística o, sin perfil, su tipo de nodo. */
export function PlaceIcon({ place, ...props }: GlyphProps & { place: MapPlace }) {
  if (place.destination) return <CategoryIcon code={place.destination.category.code} {...props} />;
  return createElement(place.kind === 'municipality' ? Building2 : MapPin, {
    ...props,
    'aria-hidden': true,
  });
}
