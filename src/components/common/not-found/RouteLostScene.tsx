import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

/*
 * "404" drawn as a route map: the first 4 and the 0 are connected route lines
 * with stations; a traveller runs along them and stops where the connection
 * breaks. The second 4 (the destination) is faded and dashed: unreachable.
 * viewBox 0 0 660 360.
 */

const FOUR_A = 'M140 300 L140 60 L50 220 L190 220';
const ZERO = 'M260 180 A90 120 0 0 1 440 180 A90 120 0 0 1 260 180';
const FOUR_B = 'M560 300 L560 60 L470 220 L610 220';
const LINK_OK = 'M190 220 C225 220 245 205 260 180';
const LINK_BROKEN_A = 'M440 180 Q445 190 449 196';
const LINK_BROKEN_B = 'M462 212 Q466 216 470 220';
/** Where the route breaks (traveller stops here). */
const BREAK = { x: 455, y: 204 } as const;

const TRAVEL_PATH = `${FOUR_A} ${LINK_OK.replace('M190 220 ', '')} A90 120 0 0 1 440 180 A90 120 0 0 1 260 180 A90 120 0 0 1 440 180 Q450 193 ${BREAK.x} ${BREAK.y}`;

const STATIONS_OK: readonly [number, number][] = [
  [140, 300], [140, 60], [50, 220], [190, 220],
  [260, 180], [350, 60], [440, 180], [350, 300],
];
const STATIONS_LOST: readonly [number, number][] = [[560, 300], [560, 60], [470, 220], [610, 220]];

const TRAIL = 80; // px of glowing trail behind the traveller
const START_DELAY = 2600; // after the lines have drawn
const TRAVEL_MS = 6800;
const HOLD_MS = 1700;
const FADE_MS = 600;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Moves the traveller + trail along the route with rAF (no re-renders). */
function useTraveller(enabled: boolean) {
  const trailRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const trail = trailRef.current;
    const dot = dotRef.current;
    if (!enabled || !trail || !dot) return;

    const total = trail.getTotalLength();
    const cycle = TRAVEL_MS + HOLD_MS + FADE_MS;
    const start = performance.now() + START_DELAY;
    let frame = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      if (elapsed >= 0) {
        const c = elapsed % cycle;
        const progress = c < TRAVEL_MS ? easeInOut(c / TRAVEL_MS) : 1;
        const opacity = c < TRAVEL_MS + HOLD_MS ? 1 : 1 - (c - TRAVEL_MS - HOLD_MS) / FADE_MS;
        const distance = progress * total;
        const point = trail.getPointAtLength(distance);
        const visibleTrail = Math.min(TRAIL, distance);

        dot.setAttribute('transform', `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
        dot.style.opacity = opacity.toFixed(3);
        trail.style.strokeDasharray = `${visibleTrail} ${total}`;
        trail.style.strokeDashoffset = String(-(distance - visibleTrail));
        trail.style.opacity = (opacity * 0.9).toFixed(3);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled]);

  return { trailRef, dotRef };
}

export function RouteLostScene() {
  const reduced = usePrefersReducedMotion();
  const { trailRef, dotRef } = useTraveller(!reduced);

  return (
    <svg
      className="nf-scene"
      viewBox="0 0 660 360"
      role="img"
      aria-labelledby="nf-scene-title"
    >
      <title id="nf-scene-title">404: la ruta se interrumpe antes de llegar al destino</title>
      <defs>
        <linearGradient id="nf-line" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2E7D32" />
          <stop offset="100%" stopColor="#004B35" />
        </linearGradient>
        <radialGradient id="nf-glow">
          <stop offset="0%" stopColor="#F2C500" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F2C500" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft ground shadow for depth */}
      <ellipse className="nf-scene__shadow" cx="330" cy="334" rx="290" ry="14" />

      {/* unreachable destination: second 4 */}
      <g className="nf-lost">
        <path className="nf-lost__line" d={FOUR_B} />
        {STATIONS_LOST.map(([x, y]) => (
          <circle key={`l-${x}-${y}`} className="nf-lost__station" cx={x} cy={y} r="8" />
        ))}
      </g>

      {/* broken connection towards the destination */}
      <path className="nf-link nf-link--broken" d={LINK_BROKEN_A} />
      <path className="nf-link nf-link--broken" d={LINK_BROKEN_B} />

      {/* reachable network: first 4, link and 0 */}
      <g className="nf-routes">
        <path className="nf-route nf-route--a" d={FOUR_A} pathLength={1} />
        <path className="nf-route nf-route--link" d={LINK_OK} pathLength={1} />
        <path className="nf-route nf-route--zero" d={ZERO} pathLength={1} />
      </g>

      {/* traveller trail; also measures the travel path */}
      <path ref={trailRef} className="nf-trail" d={TRAVEL_PATH} />

      <g className="nf-stations">
        {STATIONS_OK.map(([x, y], i) => (
          <circle
            key={`s-${x}-${y}`}
            className="nf-station"
            cx={x}
            cy={y}
            r={i === 3 || i === 4 ? 10 : 8}
            style={{ animationDelay: `${1.2 + i * 0.09}s` }}
          />
        ))}
      </g>

      {/* break marker */}
      <g className="nf-break" transform={`translate(${BREAK.x} ${BREAK.y})`}>
        <circle className="nf-break__ring" r="12" />
        <circle className="nf-break__ring nf-break__ring--late" r="12" />
        <circle className="nf-break__core" r="11" />
        <text className="nf-break__mark" y="4.5">?</text>
      </g>

      {/* traveller (hidden until the rAF loop moves it; stays hidden with reduced motion) */}
      <g ref={dotRef} className="nf-traveller" transform="translate(140 300)" style={{ opacity: 0 }}>
        <circle r="22" fill="url(#nf-glow)" />
        <circle className="nf-traveller__dot" r="7" />
      </g>
    </svg>
  );
}
