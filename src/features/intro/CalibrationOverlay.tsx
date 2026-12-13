import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { siteConfig } from '../../config/site';
import {
  CALIBRATION_POINTS,
  INTRO_STORAGE_KEY,
  introGeometry,
  type CalibrationPointId,
  type EmblemPoint,
} from './introConfig';

type CalibrationMap = Record<CalibrationPointId, EmblemPoint>;

function defaults(): CalibrationMap {
  return {
    centro: { ...introGeometry.center },
    left: { ...introGeometry.nodes[0]! },
    'top-left': { ...introGeometry.nodes[1]! },
    top: { ...introGeometry.nodes[2]! },
    'top-right': { ...introGeometry.nodes[3]! },
    right: { ...introGeometry.nodes[4]! },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * ?calibrar=1 — calibration mode.
 * Click each of the six points on the emblem; coordinates are computed as a
 * percentage of the emblem's rendered width/height. Output JSON to copy and
 * paste into `introConfig.ts`. Nothing is written to the source or to
 * `public/Logo.png`. Persisted to localStorage for convenience only.
 */
export function CalibrationOverlay() {
  const [points, setPoints] = useState<CalibrationMap>(() => {
    try {
      const saved = window.localStorage.getItem(INTRO_STORAGE_KEY);
      if (saved) return { ...defaults(), ...(JSON.parse(saved) as Partial<CalibrationMap>) };
    } catch {
      /* ignore */
    }
    return defaults();
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const emblemRef = useRef<HTMLDivElement>(null);

  const activePoint = CALIBRATION_POINTS[activeIndex]!;

  const json = useMemo(() => JSON.stringify(points, null, 2), [points]);

  useEffect(() => {
    try {
      window.localStorage.setItem(INTRO_STORAGE_KEY, json);
    } catch {
      /* ignore */
    }
  }, [json]);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      const rect = emblemRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const x = round2(((event.clientX - rect.left) / rect.width) * 100);
      const y = round2(((event.clientY - rect.top) / rect.height) * 100);
      const id = CALIBRATION_POINTS[activeIndex]!.id;
      setPoints((prev) => ({ ...prev, [id]: { x, y } }));
      setCopied(false);
      // advance to next point for convenience
      setActiveIndex((i) => (i + 1) % CALIBRATION_POINTS.length);
    },
    [activeIndex],
  );

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
    } catch {
      // fallback: select textarea
      const el = document.getElementById('qc-calib-json') as HTMLTextAreaElement | null;
      el?.select();
    }
  }

  return (
    <div
      className="intro-calib"
      role="dialog"
      aria-label="Calibración de puntos"
      aria-modal="false"
    >
      <div className="intro-calib__panel">
        <h2 className="intro-calib__title">Calibración · ?calibrar=1</h2>
        <p className="intro-calib__help">
          Haz clic sobre cada punto del emblema. Punto activo: <strong>{activePoint.label}</strong>.
          Coordenadas en % del ancho/alto del emblema. Copia el JSON y pégalo en{' '}
          <code>src/features/intro/introConfig.ts</code>. No se modifica{' '}
          <code>public/Logo.png</code>.
        </p>

        <div className="intro-calib__emblem" ref={emblemRef} onClick={handleClick}>
          <img src={siteConfig.logoSrc} alt="Emblema Q-Conecta" draggable={false} />
          {/* markers for current values */}
          <svg
            className="intro-calib__marks"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {CALIBRATION_POINTS.map((pt, i) => {
              const p = points[pt.id];
              return (
                <g key={pt.id} className={i === activeIndex ? 'is-active' : undefined}>
                  <circle cx={p.x} cy={p.y} r={1.6} />
                  <text x={p.x + 2} y={p.y - 2}>
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <ol className="intro-calib__list">
          {CALIBRATION_POINTS.map((pt, i) => {
            const p = points[pt.id];
            return (
              <li key={pt.id}>
                <button
                  type="button"
                  className={i === activeIndex ? 'is-active' : undefined}
                  onClick={() => setActiveIndex(i)}
                >
                  {i + 1}. {pt.label}:{' '}
                  <code>
                    {p.x}, {p.y}
                  </code>
                </button>
              </li>
            );
          })}
        </ol>

        <label className="intro-calib__jsonlabel" htmlFor="qc-calib-json">
          JSON (copiar → introConfig.ts)
        </label>
        <textarea
          id="qc-calib-json"
          className="intro-calib__json"
          readOnly
          value={json}
          rows={14}
        />

        <div className="intro-calib__actions">
          <button type="button" onClick={copyJson}>
            {copied ? 'Copiado ✓' : 'Copiar JSON'}
          </button>
          <button type="button" onClick={() => setPoints(defaults())}>
            Restablecer
          </button>
        </div>
      </div>
    </div>
  );
}
