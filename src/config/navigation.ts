/**
 * Navigation configuration.
 * Approved menu (replaces previous provisional items).
 * Every option opens its OWN React Router page — no in-page-only jumps,
 * no empty screens. No invented content.
 */
export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  /** Real route path. */
  readonly href: string;
}

export const navigationItems: readonly NavigationItem[] = [
  { id: 'inicio', label: 'Inicio', href: '/' },
  { id: 'destinos', label: 'Destinos', href: '/destinos' },
  { id: 'mapa-turistico', label: 'Mapa', href: '/mapa-turistico' },
  { id: 'rutas', label: 'Rutas', href: '/rutas' },
] as const;

/** Discreet header CTA (pill, dark green + gold border). Not a menu option. */
export const headerCta = {
  label: 'Explorar Mapa',
  href: '/mapa-turistico',
} as const;

/** Hero quick-access cards on the home page. Each one opens an existing route. */
export interface HomeQuickLink {
  readonly id: 'destinos' | 'rutas' | 'explorar';
  readonly title: string;
  readonly subtitle: string;
  readonly href: string;
}

export const homeQuickLinks: readonly HomeQuickLink[] = [
  { id: 'destinos', title: 'Destinos', subtitle: 'Lugares turísticos', href: '/destinos' },
  { id: 'rutas', title: 'Rutas', subtitle: 'Cómo llegar', href: '/rutas' },
  { id: 'explorar', title: 'Explorar', subtitle: 'Mapa turístico', href: '/mapa-turistico' },
] as const;

/** Where the destinations search sends its query (read by DestinosPage as `?q=`). */
export const destinationSearchPath = '/destinos';

/** Where "iniciar exploración" style anchors point (kept for compatibility). */
export const exploreTarget = '#categorias';
