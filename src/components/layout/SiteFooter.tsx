import { Globe2, Leaf } from 'lucide-react';
import { Logo } from '../common/Logo';

/**
 * Low single-row dark footer. No logo, no name.
 * location | Conectividad regional | Desarrollo local (icons)
 * + "Síguenos:" social icons WITHOUT links. Curved stripes corner right.
 * No invented links/socials/contacts.
 */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <svg
        className="site-footer__stripes"
        viewBox="0 0 200 120"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="none"
      >
        <path d="M200 0 C150 20 120 60 110 120 L200 120 Z" fill="#D5A83F" opacity="0.9" />
        <path d="M200 30 C170 45 150 75 150 120 L200 120 Z" fill="#164B35" opacity="0.95" />
        <path d="M200 70 C185 80 175 100 175 120 L200 120 Z" fill="#397F91" opacity="0.95" />
      </svg>

      <div className="container site-footer__row">
        <span className="site-footer__logo">
          <Logo variant="on-dark" kind="name" />
        </span>
        <span className="site-footer__item">
          <Globe2 size={16} aria-hidden="true" /> Conectividad regional
        </span>
        <span className="site-footer__item">
          <Leaf size={16} aria-hidden="true" /> Desarrollo local
        </span>

        <a className="site-footer__item" href="/creditos" >Créditos de imágenes</a>
        <span className="site-footer__social">
          <span className="site-footer__social-label">Síguenos:</span>
          <span
            className="site-footer__social-icon"
            role="img"
            aria-label="Facebook (sin enlace)"
            title="Facebook"
          >
            <SocialFacebook />
          </span>
          <span
            className="site-footer__social-icon"
            role="img"
            aria-label="YouTube (sin enlace)"
            title="YouTube"
          >
            <SocialYoutube />
          </span>
          <span
            className="site-footer__social-icon"
            role="img"
            aria-label="Instagram (sin enlace)"
            title="Instagram"
          >
            <SocialInstagram />
          </span>
        </span>
      </div>
    </footer>
  );
}

/* Own minimal SVGs for social icons (no external brand pack; no links). */
function SocialFacebook() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="currentColor">
      <path d="M13.5 21v-7h2.4l.4-2.8h-2.8V9.5c0-.8.3-1.4 1.5-1.4h1.3V5.6c-.7-.1-1.5-.2-2.2-.2-2.2 0-3.7 1.3-3.7 3.8v1.6H8.2V14h2.4v7h2.9z" />
    </svg>
  );
}
function SocialYoutube() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="currentColor">
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.7-1.8C18.3 5 12 5 12 5s-6.3 0-7.9.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.7 1.8C5.7 19 12 19 12 19s6.3 0 7.9-.4a2.5 2.5 0 0 0 1.7-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3-5.2 3z" />
    </svg>
  );
}
function SocialInstagram() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
