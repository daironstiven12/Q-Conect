import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { siteConfig } from '../../config/site';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { IntroSvgLayer } from './IntroSvgLayer';
import { CalibrationOverlay } from './CalibrationOverlay';
import { INTRO_QUERY_CALIBRATE, INTRO_SESSION_KEY, introText, introTiming } from './introConfig';

type Phase = 'idle' | 'playing' | 'lit' | 'welcome' | 'reveal' | 'done';

function markSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    /* ignore */
  }
}

/**
 * Q-Conecta intro / loading screen.
 * CSS/SVG animation + a SINGLE hard `setTimeout` close (not dependent on
 * animationend/CSS events). Total <= 2.2 s. Automatic. No "Saltar".
 * Non-blocking; try/catch + onError + safety timeout. Once per session;
 * `?intro=1` repeats; `?calibrar=1` calibrates; reduced-motion short fade;
 * offline-safe (local logo, no network). Warm light bg + organic accents.
 */
export function IntroSplash() {
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = usePrefersReducedMotion();

  const calibrating = searchParams.get(INTRO_QUERY_CALIBRATE) === '1';

  const [phase, setPhase] = useState<Phase>(() => {
    try {
      if (calibrating) return 'idle';
    } catch {
      /* ignore */
    }
    return 'playing';
  });
  const [logoReady, setLogoReady] = useState(false);
  const pinRef = useRef<SVGGElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  const dismiss = useCallback(() => {
    // bulletproof: always close, regardless of animation/CSS events
    try { clearTimers(); } catch { /* ignore */ }
    try { markSeen(); } catch { /* ignore */ }
    try { setPhase('done'); } catch { /* ignore */ }
  }, [clearTimers]);

  // reveal origin = pin position (fallback center)
  const beginReveal = useCallback(() => {
    setPhase('reveal');
    try {
      const overlay = overlayRef.current;
      const pin = pinRef.current?.getBoundingClientRect();
      if (overlay && pin) {
        overlay.style.setProperty('--reveal-x', `${pin.left + pin.width / 2}px`);
        overlay.style.setProperty('--reveal-y', `${pin.top + pin.height / 2}px`);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (calibrating) return;
    if (phase === 'done') return;
    // (Re)schedule on mount AND on React StrictMode remount; always clean up first.
    clearTimers();
    try {
      if (prefersReducedMotion) {
        const total = introTiming.reducedFadeMs;
        timersRef.current.push(window.setTimeout(() => beginReveal(), total * 0.5));
        timersRef.current.push(window.setTimeout(() => dismiss(), total));
      } else {
        const T = introTiming;
        timersRef.current.push(window.setTimeout(() => setPhase('lit'), T.litAtMs));
        timersRef.current.push(window.setTimeout(() => setPhase('welcome'), T.welcomeAtMs));
        timersRef.current.push(window.setTimeout(() => beginReveal(), T.revealAtMs));
        // SINGLE hard close — independent of any animation event
        timersRef.current.push(window.setTimeout(() => dismiss(), T.totalMs));
      }
    } catch {
      window.setTimeout(() => dismiss(), 0);
    }
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calibrating, prefersReducedMotion]);


  if (calibrating) return <CalibrationOverlay />;
  if (phase === 'done' || phase === 'idle') return null;

  const reduced = prefersReducedMotion;
  const lit = phase === 'lit' || phase === 'welcome' || phase === 'reveal';

  return (
    <div
      ref={overlayRef}
      className={[
        'intro-overlay',
        `intro-overlay--${phase}`,
        lit ? 'intro-overlay--lit' : '',
        reduced ? 'intro-overlay--reduced' : '',
        logoReady ? 'is-logo-ready' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="presentation"
      style={{ '--reveal-x': '50%', '--reveal-y': '50%' } as CSSProperties}
    >
      <div className="intro-stage">
        <div className="intro-emblem">
          {/* original logo, full color from start; never modified/recolored */}
          <img
            className="intro-logo"
            src={siteConfig.logoSrc}
            alt={introText.logoAlt}
            draggable={false}
            onLoad={() => setLogoReady(true)}
            onError={() => setLogoReady(true)}
          />
          {!reduced && <IntroSvgLayer pinRef={pinRef} />}
        </div>
        <p
          className={`intro-welcome${phase === 'welcome' || phase === 'reveal' ? ' is-visible' : ''}`}
          aria-live="polite"
        >
          {introText.welcome}
        </p>
      </div>
    </div>
  );
}
