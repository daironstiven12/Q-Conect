import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from 'd3-force';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { QUIBDO_CENTER_ID, cardImage, destinos, type Destination } from '../../mocks/destinos';
import { DestinoOverlay, type OverlayNode } from './DestinoOverlay';

const ILLUSTRATIVE = 'Conexiones de referencia';

interface GNode extends SimulationNodeDatum {
  id: string;
  name: string;
  category: string;
  photo: string | null;
  r: number;
  isCenter: boolean;
  ref?: Destination;
}
type GLink = SimulationLinkDatum<GNode> & { source: string | GNode; target: string | GNode };

/**
 * Obsidian-style living graph with d3-force.
 * Nodes float calmly, react to cursor, draggable; links follow; no clumping;
 * stay inside bounds. Paused offscreen; static with reduced-motion.
 * Large nodes with photo + name; center Quibdó with photo + bigger.
 * Click any node -> overlay. Illustrative connections + legend.
 * Single source: src/mocks/destinos.ts.
 */
export function ForceGraph() {
  const reduced = usePrefersReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<Simulation<GNode, GLink> | null>(null);
  const dragRef = useRef<GNode | null>(null);

  const [nodes, setNodes] = useState<GNode[]>([]);
  const [links, setLinks] = useState<GLink[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<OverlayNode | null>(null);
  const [size, setSize] = useState({ w: 960, h: 600 });

  // build graph data
  const data = useMemo(() => {
    const ns: GNode[] = [
      {
        id: QUIBDO_CENTER_ID,
        name: 'Quibdó',
        category: 'Ciudad',
        photo: '/destinos/quibdo/cover.webp',
        r: 46,
        isCenter: true,
      },
      ...destinos.filter((d) => d.id !== QUIBDO_CENTER_ID).map((d): GNode => ({
        id: d.id,
        name: d.name,
        category: d.category,
        photo: cardImage(d).src,
        r: 34,
        isCenter: false,
        ref: d,
      })),
    ];
    const ls = new Set<string>();
    const L: GLink[] = [];
    const add = (a: string, b: string) => {
      if (a === b) return;
      const k = [a, b].sort().join('|');
      if (ls.has(k)) return;
      ls.add(k);
      L.push({ source: a, target: b });
    };
    for (const d of destinos) {
      add(QUIBDO_CENTER_ID, d.id);
      for (const c of d.connections) if (c !== QUIBDO_CENTER_ID) add(d.id, c);
    }
    return { ns, L };
  }, []);

  // size
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // simulation
  useEffect(() => {
    const { ns, L } = data;
    const W = size.w;
    const H = size.h;
    // init positions
    ns.forEach((n, i) => {
      if (n.isCenter) {
        n.x = W / 2;
        n.y = H / 2;
      } else {
        const a = (i / ns.length) * Math.PI * 2;
        n.x = W / 2 + Math.cos(a) * W * 0.3;
        n.y = H / 2 + Math.sin(a) * H * 0.3;
      }
    });

    const linksCopy: GLink[] = L.map((l) => ({ ...l }));
    const sim = forceSimulation<GNode, GLink>(ns)
      .force(
        'link',
        forceLink<GNode, GLink>(linksCopy)
          .id((d) => d.id)
          .distance(150)
          .strength(0.4),
      )
      .force('charge', forceManyBody().strength(-420).distanceMax(420))
      .force('center', forceCenter(W / 2, H / 2).strength(0.06))
      .force(
        'collide',
        forceCollide<GNode>()
          .radius((d) => d.r + 26)
          .strength(0.9),
      )
      .force('x', forceX(W / 2).strength(0.015))
      .force('y', forceY(H / 2).strength(0.015))
      .velocityDecay(0.55)
      .alphaDecay(0.05)
      .alphaMin(0.05)
      .alphaTarget(0); // calm; settles but clickable (reheat on hover/drag)

    simRef.current = sim;

    const clamp = (n: GNode) => {
      const m = n.r + 8;
      n.x = Math.max(m, Math.min(W - m, n.x ?? W / 2));
      n.y = Math.max(m, Math.min(H - m, n.y ?? H / 2));
    };

    const emit = () => {
      for (const n of ns) clamp(n);
      setNodes([...ns]);
      const ls2 = (sim.force('link') as ReturnType<typeof forceLink<GNode, GLink>>).links();
      setLinks([...ls2]);
      (window as unknown as { __sim?: unknown }).__sim = sim;
    };

    if (reduced) {
      // static: run to convergence, no animation
      sim.stop();
      for (let i = 0; i < 300; i++) sim.tick();
      emit();
    } else {
      sim.on('tick', emit);
    }

    // paused offscreen
    let obs: IntersectionObserver | null = null;
    const el = wrapRef.current;
    if (el && typeof IntersectionObserver !== 'undefined' && !reduced) {
      obs = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          if (visible) sim.restart();
          else sim.stop();
        },
        { threshold: 0.02 },
      );
      obs.observe(el);
    }

    return () => {
      sim.stop();
      obs?.disconnect();
      simRef.current = null;
    };
  }, [data, size.w, size.h, reduced]);

  // drag
  const onPointerDown = useCallback((e: React.PointerEvent, node: GNode) => {
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = node;
    node.fx = node.x;
    node.fy = node.y;
    simRef.current?.alphaTarget(0.05).restart();
  }, []);
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const node = dragRef.current;
      const svg = svgRef.current;
      if (!node || !svg) return;
      const rect = svg.getBoundingClientRect();
      node.fx = ((e.clientX - rect.left) / rect.width) * size.w;
      node.fy = ((e.clientY - rect.top) / rect.height) * size.h;
    },
    [size.w, size.h],
  );
  const onPointerUp = useCallback(() => {
    const node = dragRef.current;
    if (node) {
      node.fx = null;
      node.fy = null;
    }
    dragRef.current = null;
    simRef.current?.alphaTarget(0);
  }, []);

  const openNode = useCallback((node: GNode) => {
    if (node.isCenter) {
      setSelected({
        id: QUIBDO_CENTER_ID,
        name: 'Quibdó',
        category: 'Ciudad',
        reseña: 'Capital del Chocó.',
        photoDir: '',
        photo: '/destinos/quibdo/cover.webp',
        hasPhoto: true,
        hasVideo: false,
        sources: [],
        locationNote: '',
        kind: 'center',
      });
      return;
    }
    if (node.ref) setSelected(node.ref);
  }, []);

  const edgeActive = (l: GLink) => {
    if (!hovered) return false;
    const s = typeof l.source === 'object' ? l.source.id : l.source;
    const t = typeof l.target === 'object' ? l.target.id : l.target;
    return s === hovered || t === hovered;
  };

  return (
    <section className="force-graph" aria-labelledby="fg-title">
      <div className="container">
        <header className="dc__header">
          <p className="qc-eyebrow">Red territorial</p>
          <h2 id="fg-title">Destinos conectados</h2>
          <p className="dc__legend">
            {ILLUSTRATIVE}. Sin distancias, tiempos ni costos. Arrastra los nodos; toca uno para
            abrirlo.
          </p>
        </header>

        <div
          className="fg__wrap"
          ref={wrapRef}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          <svg
            ref={svgRef}
            className="fg__svg"
            viewBox={`0 0 ${size.w} ${size.h}`}
            role="img"
            aria-label="Grafo de destinos conectados a Quibdó"
          >
            <defs>
              {nodes.map((n) =>
                n.photo ? (
                  <pattern key={n.id} id={`fg-pat-${n.id}`} width="1" height="1" patternContentUnits="objectBoundingBox">
                    <image href={n.photo} width="1" height="1" preserveAspectRatio="xMidYMid slice" />
                  </pattern>
                ) : null,
              )}
            </defs>
            {/* edges */}
            <g className="fg__edges">
              {links.map((l, i) => {
                const s = l.source as GNode;
                const t = l.target as GNode;
                if (!s || !t || s.x == null || t.x == null) return null;
                const active = edgeActive(l);
                return (
                  <line
                    key={i}
                    x1={s.x}
                    y1={s.y}
                    x2={t.x}
                    y2={t.y}
                    className={`fg__edge${active ? ' is-active' : ''}`}
                  />
                );
              })}
            </g>
            {/* nodes */}
            <g className="fg__nodes">
              {nodes.map((n) => (
                <g
                  key={n.id}
                  transform={`translate(${n.x ?? 0} ${n.y ?? 0})`}
                  className={`fg__node${n.isCenter ? ' fg__node--center' : ''}${hovered === n.id ? ' is-hover' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${n.name} — ${n.category}`}
                  onPointerDown={(e) => onPointerDown(e, n)}
                  onMouseEnter={() => setHovered(n.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(n.id)}
                  onBlur={() => setHovered(null)}
                  onClick={() => openNode(n)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openNode(n);
                    }
                  }}
                >
                  <circle className="fg__ring" r={n.r} />
                  {n.photo ? (
                    <circle r={n.r - 4} fill={`url(#fg-pat-${n.id})`} />
                  ) : (
                    <circle r={n.r - 4} className="fg__nophoto" />
                  )}
                  <text className="fg__name" y={n.r + 16} textAnchor="middle">
                    {short(n.name)}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        </div>
      </div>

      <DestinoOverlay node={selected} onClose={() => setSelected(null)} />
    </section>
  );
}

function short(name: string): string {
  return name.length > 20 ? name.slice(0, 19) + '…' : name;
}
