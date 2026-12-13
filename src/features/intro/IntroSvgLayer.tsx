import type { CSSProperties, Ref } from 'react';
import { introGeometry, type EmblemPoint, type NodeId } from './introConfig';

interface IntroSvgLayerProps {
  /** Ref to the central pin element, used to compute reveal origin. */
  pinRef: Ref<SVGGElement>;
}

/** Node lookup by id. */
const NODE_BY_ID = new Map(introGeometry.nodes.map((node) => [node.id, node]));

function nodePos(id: NodeId): EmblemPoint {
  return NODE_BY_ID.get(id) ?? introGeometry.center;
}

/**
 * Animated SVG layer rendered ON TOP of the unmodified original logo.
 * CSS keyframes (intro.css) drive: pin drop+bounce+pulse, stroke-dashoffset
 * line/arc drawing, node ignition, progress ring, traveling light dot.
 */
export function IntroSvgLayer({ pinRef }: IntroSvgLayerProps) {
  const { center, nodes, arcPairs, ringRadius } = introGeometry;

  // Center-to-node connector lines.
  const lines = nodes.map((node, index) => ({
    key: `line-${node.id}`,
    x1: center.x,
    y1: center.y,
    x2: node.x,
    y2: node.y,
    index,
  }));

  // Arcs between neighboring nodes (approximated with quadratic curves bulging outward).
  const arcs = arcPairs.map(([fromId, toId], index) => {
    const a = nodePos(fromId);
    const b = nodePos(toId);
    // control point pushed away from center for a gentle outer arc
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = mx - center.x;
    const dy = my - center.y;
    const len = Math.hypot(dx, dy) || 1;
    const bulge = 6;
    const cx = mx + (dx / len) * bulge;
    const cy = my + (dy / len) * bulge;
    return {
      key: `arc-${fromId}-${toId}`,
      d: `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`,
      index,
    };
  });

  // Combined path for the traveling light dot: center->each node, then arcs.
  const sparkPath = [
    ...lines.map((l) => `M ${l.x1} ${l.y1} L ${l.x2} ${l.y2}`),
    ...arcPairs.map(([fromId, toId]) => {
      const a = nodePos(fromId);
      const b = nodePos(toId);
      return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
    }),
  ].join(' ');

  return (
    <svg
      className="intro-svg"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="qc-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <path id="qc-spark-path" d={sparkPath} />
      </defs>

      {/* Progress ring around the emblem. */}
      <circle className="intro-ring" cx={50} cy={50} r={ringRadius} pathLength={1} fill="none" />

      {/* Center -> node connector lines. */}
      {lines.map((line) => (
        <line
          key={line.key}
          className="intro-line"
          style={{ '--i': line.index } as CSSProperties}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          pathLength={1}
        />
      ))}

      {/* Arcs between neighboring nodes. */}
      {arcs.map((arc) => (
        <path
          key={arc.key}
          className="intro-arc"
          style={{ '--i': arc.index } as CSSProperties}
          d={arc.d}
          pathLength={1}
          fill="none"
        />
      ))}

      {/* Nodes (ignite gold). */}
      {nodes.map((node, index) => (
        <circle
          key={`node-${node.id}`}
          className="intro-node"
          style={{ '--i': index } as CSSProperties}
          cx={node.x}
          cy={node.y}
          r={1.8}
          filter="url(#qc-glow)"
        />
      ))}

      {/* Traveling light dot. */}
      <circle className="intro-spark" r={1.1} filter="url(#qc-glow)">
        <animateMotion dur="1.1s" begin="0.6s" fill="freeze" repeatCount="1" calcMode="linear">
          <mpath href="#qc-spark-path" />
        </animateMotion>
      </circle>

      {/* Central location pin (overlay) with drop + bounce + pulse. */}
      <g ref={pinRef} className="intro-pin" transform={`translate(${center.x} ${center.y})`}>
        <circle className="intro-pin__pulse" cx={0} cy={0} r={3} fill="none" />
        <path
          className="intro-pin__shape"
          d="M0,-4.2 C-2.3,-4.2 -3.8,-2.6 -3.8,-0.7 C-3.8,1.4 0,4.6 0,4.6 C0,4.6 3.8,1.4 3.8,-0.7 C3.8,-2.6 2.3,-4.2 0,-4.2 Z"
          filter="url(#qc-glow)"
        />
        <circle className="intro-pin__dot" cx={0} cy={-0.7} r={1.25} />
      </g>
    </svg>
  );
}
