import { useId } from 'react';
import { ChevronDown, Mouse } from 'lucide-react';

/** Yellow-to-green brush stroke drawn under the highlighted title word. */
export function HeroSwoosh() {
  const gradientId = `${useId()}-swoosh`;
  return (
    <svg className="hero__swoosh" viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F2C500" />
          <stop offset="55%" stopColor="#F2C500" />
          <stop offset="100%" stopColor="#2E7D32" />
        </linearGradient>
      </defs>
      <path
        d="M4 22 C 70 6, 170 2, 296 12 C 200 9, 110 13, 10 27 Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
}

/** "Desliza para descubrir" cue: mouse + label + bouncing chevron, links to the next section. */
export function HeroScrollCue({ targetId }: { targetId: string }) {
  return (
    <a className="hero__scroll" href={`#${targetId}`}>
      <Mouse className="hero__scroll-mouse" size={30} strokeWidth={1.6} aria-hidden="true" />
      <span className="hero__scroll-text">Desliza para descubrir</span>
      <ChevronDown className="hero__scroll-arrow" size={20} strokeWidth={2} aria-hidden="true" />
    </a>
  );
}

/** Organic green and yellow waves at the bottom corners of the hero (centre stays clear). */
export function HeroWaves() {
  return (
    <svg className="hero__waves" viewBox="0 0 1600 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {/* left: green band with a yellow ribbon */}
      <path className="hero__waves-path hero__waves-path--green" d="M0 58 C 160 22, 360 40, 560 140 L0 140 Z" />
      <path className="hero__waves-path hero__waves-path--yellow" d="M180 66 C 330 50, 470 70, 640 140 L560 140 C 430 84, 320 72, 180 66 Z" />
      <path className="hero__waves-path hero__waves-path--deep" d="M0 98 C 220 70, 420 96, 560 140 L0 140 Z" />
      {/* right: yellow sweep under a deep green swell */}
      <path className="hero__waves-path hero__waves-path--yellow" d="M1600 56 C 1480 70, 1390 108, 1330 140 L1600 140 Z" />
      <path className="hero__waves-path hero__waves-path--green" d="M1600 84 C 1440 96, 1300 112, 1130 140 L1600 140 Z" />
      <path className="hero__waves-path hero__waves-path--deep" d="M1600 112 C 1460 118, 1320 126, 1200 140 L1600 140 Z" />
    </svg>
  );
}
