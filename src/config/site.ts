/**
 * Site-wide configuration. No backend is contacted in this stage.
 * Values that are not yet approved are marked as provisional.
 */
export const siteConfig = {
  name: 'Q-Conecta',
  /** Full application name used in the PWA manifest and document titles. */
  fullName: 'Q-Conecta — Descubre el Chocó, conecta con su esencia',
  shortName: 'Q-Conecta',
  /** Location scope. Real geographic context, not invented tourism data. */
  location: 'Quibdó y sus alrededores, Chocó, Colombia',
  lang: 'es',
  locale: 'es-CO',
  description:
    'Plataforma de información y conectividad turística de Quibdó y sus alrededores, Chocó, Colombia.',
  /** Original full logo `public/Logo.png` (intro/favicon/details; never modified). */
  logoSrc: '/Logo.png',
  /** Name-only logo (trimmed WebP copy, original untouched). Bar + footer. */
  logoNameSrc: '/logo-nombre.webp',
  logoNameWhiteSrc: '/logo-nombre-blanco.webp',
  /** Emblem-only copy. */
  logoEmblemaSrc: '/logo-emblema.png',
  logoAlt: 'Q-Conecta',
  /** Warm white base color, aligned with the project palette. */
  themeColor: '#164B35',
  backgroundColor: '#F8F7F1',
  /** Real social/institutional links. Empty until officially provided — nothing invented. */
  institutionalLinks: [] as readonly InstitutionalLink[],
  socialLinks: [] as readonly SocialLink[],
} as const;

export interface InstitutionalLink {
  readonly label: string;
  readonly href: string;
}

export interface SocialLink {
  readonly label: string;
  readonly href: string;
  readonly network: string;
}
