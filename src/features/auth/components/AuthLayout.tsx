import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { siteConfig } from '../../../config/site';
import { AuthShowcase, type AuthShowcaseVariant } from './AuthShowcase';

interface AuthLayoutProps {
  title: string;
  intro: string;
  /** Copy shown on the photo panel. */
  variant: AuthShowcaseVariant;
  /** Wider form column (registration uses two-column rows). */
  wide?: boolean;
  children: ReactNode;
}

/**
 * Split auth screen: photo panel on the left, form on the right.
 * Below 992px the photo panel is hidden and the logo works as a compact header.
 */
export function AuthLayout({ title, intro, variant, wide = false, children }: AuthLayoutProps) {
  return (
    <div className="auth">
      <AuthShowcase variant={variant} />

      <section className="auth-panel" aria-labelledby="auth-title">
        <ContourLines />
        <div className={`auth-panel__inner${wide ? ' auth-panel__inner--wide' : ''}`}>
          <Link className="auth-panel__logo" to="/" aria-label="Q-Conecta — ir al inicio">
            {/* original logo, untouched */}
            <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} width={1254} height={1254} fetchPriority="high" />
          </Link>
          <h1 id="auth-title" className="auth-panel__title">
            {title}
          </h1>
          <p className="auth-panel__intro">{intro}</p>
          {children}
        </div>
        <CornerWaves />
      </section>
    </div>
  );
}

/** Divider line with centred text (e.g. "¿No tienes una cuenta?"). */
export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <div className="auth-divider">
      <span className="auth-divider__text">{children}</span>
    </div>
  );
}

function ContourLines() {
  return (
    <svg className="auth-panel__contours" viewBox="0 0 600 800" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" focusable="false">
      <path d="M380 0 C 420 90, 560 110, 600 70" />
      <path d="M330 0 C 380 130, 540 160, 600 120" />
      <path d="M280 0 C 340 170, 520 210, 600 175" />
      <path d="M600 520 C 520 540, 470 620, 500 700 C 520 760, 580 780, 600 770" />
      <path d="M600 580 C 550 600, 520 650, 540 700 C 555 735, 585 745, 600 740" />
      <path d="M0 640 C 60 610, 120 650, 140 720 C 150 760, 130 790, 120 800" />
    </svg>
  );
}

function CornerWaves() {
  return (
    <svg className="auth-panel__waves" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="auth-wave--yellow" d="M600 10 C 540 14, 480 40, 430 120 L600 120 Z" />
      <path className="auth-wave--light" d="M600 44 C 470 40, 330 70, 240 120 L600 120 Z" />
      <path className="auth-wave--green" d="M600 72 C 470 72, 300 96, 160 120 L600 120 Z" />
    </svg>
  );
}
