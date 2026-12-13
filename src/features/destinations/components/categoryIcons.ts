import { Drama, Landmark, Leaf, Waves, type LucideIcon } from 'lucide-react';
import type { DestinationCategory } from '../../../mocks/destinos';

/** One icon per tourism category (cards, chips, map panel). */
export const CATEGORY_ICONS: Record<DestinationCategory, LucideIcon> = {
  natural: Leaf,
  cultural: Drama,
  historica: Landmark,
  recreativa: Waves,
};
