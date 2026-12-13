/** Provisional visual category card (not a functional module). */
export interface TourismCategory {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  /** Lucide icon name, resolved in the component layer. */
  readonly icon: CategoryIcon;
}

export type CategoryIcon = 'nature' | 'culture' | 'history' | 'recreation';
