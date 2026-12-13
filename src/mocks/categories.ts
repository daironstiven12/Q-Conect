import type { TourismCategory } from '../types/category';

/**
 * Local demonstration data for the four provisional visual categories.
 * Exactly the approved titles/descriptions; no invented destinations.
 */
export const homeCategories: readonly TourismCategory[] = [
  {
    id: 'naturaleza',
    title: 'Naturaleza',
    description: 'Paisajes que inspiran.',
    icon: 'nature',
  },
  {
    id: 'cultura',
    title: 'Cultura',
    description: 'Tradición viva.',
    icon: 'culture',
  },
  {
    id: 'historica',
    title: 'Histórica',
    description: 'Memoria viva.',
    icon: 'history',
  },
  {
    id: 'recreativa',
    title: 'Recreativa',
    description: 'Vive el Chocó.',
    icon: 'recreation',
  },
] as const;
