import { useState } from 'react';
import { siteConfig } from '../../config/site';

interface LogoProps {
  className?: string;
  variant?: 'on-light' | 'on-dark';
  /** 'name' = name-only logo (bar/footer); 'full' = original Logo.png; 'emblema' = emblem-only. */
  kind?: 'name' | 'full' | 'emblema';
  showName?: boolean;
}

/**
 * Original Q-Conecta logo (`public/Logo.png`, never modified/recolored).
 * Proportions preserved (object-fit contain). Name appears once in the bar.
 * Textual wordmark fallback if image fails — not a substitute logo.
 */
export function Logo({ className = '', variant = 'on-light', kind = 'name' }: LogoProps) {
  // header (kind='name' on-light) stays colored; FOOTER on-dark uses white name-only copy.
  // originals are never modified; white copy is derived separately.
  const src =
    kind === 'name'
      ? variant === 'on-dark'
        ? siteConfig.logoNameWhiteSrc
        : siteConfig.logoNameSrc
      : kind === 'emblema'
        ? siteConfig.logoEmblemaSrc
        : siteConfig.logoSrc;
  const [imageFailed, setImageFailed] = useState(false);
  const classes = ['qc-logo', `qc-logo--${variant}`, className].filter(Boolean).join(' ');

  return (
    <span className={classes}>
      {!imageFailed ? (
        <img
          className="qc-logo__img"
          src={src}
          alt={siteConfig.logoAlt}
          decoding="async"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="qc-logo__wordmark" role="img" aria-label={siteConfig.logoAlt}>
          <span aria-hidden="true">{siteConfig.name}</span>
        </span>
      )}
    </span>
  );
}
