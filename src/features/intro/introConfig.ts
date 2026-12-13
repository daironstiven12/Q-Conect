/**
 * Q-Conecta intro/loading screen — SINGLE SOURCE OF TRUTH.
 *
 * Geometry values are percentages (0-100) of the CIRCULAR EMBLEM's width/height.
 * The emblem itself is the unmodified original `public/Logo.png`; this layer is
 * drawn on top. Because the model cannot visually inspect the image, the defaults
 * come from the user's written approximations and can be corrected precisely at
 * runtime via `?calibrar=1`. Nothing here edits or recolors the logo file.
 */

/** A point in emblem-percentage coordinates. */
export interface EmblemPoint {
  readonly x: number;
  readonly y: number;
}

export type NodeId = 'left' | 'top-left' | 'top' | 'top-right' | 'right';

export interface IntroNode extends EmblemPoint {
  readonly id: NodeId;
  readonly label: string;
}

/** The six clickable points in calibration mode (order = display order). */
export const CALIBRATION_POINTS = [
  { id: 'centro', label: 'centro (pin)' },
  { id: 'left', label: 'izquierda' },
  { id: 'top-left', label: 'arriba izquierda' },
  { id: 'top', label: 'arriba' },
  { id: 'top-right', label: 'arriba derecha' },
  { id: 'right', label: 'derecha' },
] as const;

export type CalibrationPointId = (typeof CALIBRATION_POINTS)[number]['id'];

/** Default geometry (approximate; refine with ?calibrar=1). */
export const introGeometry = {
  /** Central location pin. */
  center: { x: 49.6, y: 30.5 } satisfies EmblemPoint,
  /** Five connected nodes around the emblem. */
  nodes: [
    { id: 'left', label: 'izquierda', x: 19.7, y: 34.4 },
    { id: 'top-left', label: 'arriba izquierda', x: 28.5, y: 18.8 },
    { id: 'top', label: 'arriba', x: 50.2, y: 10.8 },
    { id: 'top-right', label: 'arriba derecha', x: 70.3, y: 18.6 },
    { id: 'right', label: 'derecha', x: 79.2, y: 34.1 },
  ] satisfies readonly IntroNode[],
  /** Arcs drawn between neighboring nodes, in ring order. */
  arcPairs: [
    ['left', 'top-left'],
    ['top-left', 'top'],
    ['top', 'top-right'],
    ['top-right', 'right'],
  ] satisfies readonly (readonly [NodeId, NodeId])[],
  /** Progress-ring radius (emblem %). Centered on full image. */
  ringRadius: 53,
} as const;

/** Millisecond timings. Whole sequence <= 3500 ms. */
export const introTiming = {
  /** Hard cap for the entire sequence including reveal. <= 2200 ms. */
  maxTotalMs: 2200,
  /** CSS animation base (kept in sync with intro.css). */
  pinDropMs: 300,
  lineDrawMs: 250,
  nodeLightMs: 200,
  arcDrawMs: 250,
  sparkMs: 1100,
  ringMs: 1200,
  /** full-color before welcome. */
  litAtMs: 1100,
  welcomeAtMs: 1500,
  revealAtMs: 1700,
  revealMs: 350,
  /** Extra grace + hard auto-dismiss safety; total <= 2200. */
  totalMs: 2100,
  /** Reduced-motion short fade. */
  reducedFadeMs: 420,
} as const;

export const introText = {
  welcome: 'Bienvenido a Q-Conecta',
  skip: 'Saltar',
  logoAlt: 'Q-Conecta',
} as const;

export const INTRO_SESSION_KEY = 'qc-intro-seen';
export const INTRO_STORAGE_KEY = 'qc-intro-geometry';
export const INTRO_QUERY_REPEAT = 'intro';
export const INTRO_QUERY_CALIBRATE = 'calibrar';
