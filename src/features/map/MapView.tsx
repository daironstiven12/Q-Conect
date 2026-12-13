import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  GUIDE_NOTE,
  CATEGORIA_LABELS,
  MAP_STYLE_URL,
  QUIBDO_CENTER,
  QUIBDO_ZOOM,
  markerLngLat,
  destinos,
  cardImage,
  nodeById,
  type Destination,
  type DestinationCategory,
} from '../../mocks/destinos';

// patched worker (console noise silenced); shared chunk co-located
try { maplibregl.setWorkerUrl('/maplibre-worker-patched.mjs'); } catch { /* noop */ }

const CATEGORIES: DestinationCategory[] = ['cultural', 'natural', 'historica', 'recreativa'];

export interface MapViewProps {
  className?: string;
  focusId?: string | null;
  onSelect?: (d: Destination | null) => void;
  compact?: boolean;
  showRoutes?: boolean;
  categoryFilter?: string | null;
  municipioFilter?: string | null;
  pitch3d?: boolean;
  search?: string;
}

interface SideListProps {
  points: Destination[];
  onPick: (d: Destination) => void;
  onClearFilters: () => void;
}

/** maplibre-gl + OpenFreeMap Liberty; filters; flyTo; verified + approximate markers; fitBounds; 3D toggle; offline/error. */
export default function MapView({ className = '', focusId = null, onSelect, compact = false, categoryFilter = null, municipioFilter = null, showRoutes = false, pitch3d = false, search = '' }: MapViewProps) { void showRoutes; void pitch3d;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [is3d, setIs3d] = useState(false);
  const [category, setCategory] = useState<DestinationCategory | null>(null);
  // latest focus target, read by the async 'load' handler (deep link / reload)
  const focusRef = useRef<string | null>(focusId);
  useEffect(() => { focusRef.current = focusId; }, [focusId]);

  const activeCategory = categoryFilter ?? category;
  const filtered = useMemo(() => {
    const q = norm(search);
    return destinos.filter((d) => d.id !== QUIBDO_CENTER_NAME_SAFE && (!activeCategory || d.category === activeCategory) && (!municipioFilter || d.municipio === municipioFilter) && (!q || norm(d.name).includes(q)));
  }, [activeCategory, municipioFilter, search]);

  useEffect(() => {
    const on = () => setOffline(false); const off = () => setOffline(true);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // init map once
  useEffect(() => {
    const markersAtMount = markersRef.current;
    const container = containerRef.current;
    if (!container) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (!webgl2Supported()) { window.setTimeout(() => setFailed(true), 0); return; }

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container, style: MAP_STYLE_URL, center: QUIBDO_CENTER, zoom: QUIBDO_ZOOM, pitch: 0, bearing: 0,
        attributionControl: { compact: true }, cooperativeGestures: true, scrollZoom: !compact,
      });
    } catch { window.setTimeout(() => setFailed(true), 0); return; }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button'; resetBtn.className = 'qc-map__reset';
    resetBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4"/></svg>';
    resetBtn.setAttribute('aria-label', 'Vista inicial'); resetBtn.title = 'Vista inicial';
    resetBtn.addEventListener('click', () => resetView());
    map.addControl({ onAdd: () => { const d = document.createElement('div'); d.className = 'maplibregl-ctrl maplibregl-ctrl-group'; d.appendChild(resetBtn); return d; }, onRemove: () => resetBtn.remove() }, 'top-right');
    map.on('error', () => { /* style noise handled; don't hard-fail on tile errors */ });

    function resetView() { fitAll(); map.setPitch(0); map.setBearing(0); }
    function fitAll() {
      const pts = markedPoints();
      if (pts.length === 0) { map.easeTo({ center: QUIBDO_CENTER, zoom: QUIBDO_ZOOM, duration: 600 }); return; }
      const b = new maplibregl.LngLatBounds();
      for (const p of pts) b.extend(p);
      map.fitBounds(b, { padding: 70, maxZoom: 14, duration: 600 });
    }

    map.on('load', () => {
      placeMarkers();
      // a selected node (?destino=) wins over the overview fit
      if (focusRef.current && focusOn(focusRef.current)) return;
      fitAll();
    });
    const resetAll = () => resetView();
    void resetAll;

    return () => { map.remove(); mapRef.current = null; markersAtMount.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  // markerPoints helper
  function markedPoints(): [number, number][] {
    const pts: [number, number][] = [];
    for (const d of filtered) { const ll = markerLngLat(d); if (ll) pts.push([ll[0], ll[1]]); }
    // always include center
    pts.push([QUIBDO_CENTER[0], QUIBDO_CENTER[1]]);
    return pts;
  }

  // place + update markers on filter
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    placeMarkers();
    fitMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, category, activeCategory, search]);

  function placeMarkers() {
    const map = mapRef.current; if (!map) return;
    for (const [, m] of markersRef.current) m.remove();
    markersRef.current.clear();
    // center Quibdó marker
    const cEl = document.createElement('div'); cEl.className = 'qc-map__marker qc-map__marker--center';
    { const im = document.createElement('img'); im.src = '/destinos/quibdo/cover.webp'; im.alt=''; im.addEventListener('error', () => { im.remove(); const fb=document.createElement('span'); fb.setAttribute('aria-hidden','true'); fb.textContent='Q'; cEl.appendChild(fb); }); cEl.appendChild(im); }
    cEl.setAttribute('aria-label', 'Quibdó');
    const centerMarker = new maplibregl.Marker({ element: cEl }).setLngLat([QUIBDO_CENTER[0], QUIBDO_CENTER[1]]).addTo(map);
    markersRef.current.set(QUIBDO_CENTER_NAME_SAFE, centerMarker);
    // center clickable
    cEl.addEventListener('click', () => onSelect?.(nodeById(QUIBDO_CENTER_NAME_SAFE) ?? null));

    for (const d of filtered) {
      const ll = markerLngLat(d); if (!ll) continue;
      const verified = d.locationVerified;
      const el = document.createElement('button'); el.type = 'button';
      el.className = `qc-map__marker qc-map__marker--photo${verified ? '' : ' qc-map__marker--approx'}`;
      el.setAttribute('aria-label', `${d.name}${verified ? '' : ' — ' + d.locationNote}`);
      const photo = cardImage(d).src;
      if (photo) { const im = document.createElement('img'); im.src = photo; im.alt = ''; im.addEventListener('error', () => { im.style.display = 'none'; const fb = document.createElement('span'); fb.className='qc-map__marker-fallback'; fb.setAttribute('aria-hidden','true'); fb.textContent='•'; el.appendChild(fb); }); el.appendChild(im); } else { const fb = document.createElement('span'); fb.setAttribute('aria-hidden','true'); fb.textContent='•'; el.appendChild(fb); }
      const marker = new maplibregl.Marker({ element: el }).setLngLat([ll[0], ll[1]]).addTo(map);
      const popup = new maplibregl.Popup({ offset: 24, closeButton: true }).setHTML(
        `<div class="qc-map__popup"><strong>${esc(d.name)}</strong><span>${esc(CATEGORIA_LABELS[d.category])}</span>${verified ? '' : `<span class="qc-map__popup-note">${esc(d.locationNote)}</span>`}</div>`,
      );
      marker.setPopup(popup);
      el.addEventListener('click', () => { onSelect?.(d); });
      markersRef.current.set(d.id, marker);
    }
    // keep the selected node highlighted after markers are rebuilt
    if (focusRef.current) markersRef.current.get(focusRef.current)?.getElement().classList.add('qc-map__marker--active');
  }

  /** Center on a node's marker, highlight it and open its popup. false = node has no marker position. */
  function focusOn(id: string): boolean {
    const map = mapRef.current; const d = nodeById(id);
    if (!map || !d) return false;
    for (const [, m] of markersRef.current) m.getElement().classList.remove('qc-map__marker--active');
    onSelect?.(d);
    const ll = markerLngLat(d);
    if (!ll) return false;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    map.flyTo({ center: [ll[0], ll[1]], zoom: 15, duration: reduce ? 0 : 1100, essential: true });
    const marker = markersRef.current.get(id);
    if (marker) {
      marker.getElement().classList.add('qc-map__marker--active');
      const popup = marker.getPopup();
      if (popup && !popup.isOpen()) marker.togglePopup();
    }
    return true;
  }

  function fitMarkers() {
    const map = mapRef.current; if (!map) return;
    const pts = markedPoints(); if (!pts.length) return;
    const b = new maplibregl.LngLatBounds(); for (const p of pts) b.extend(p); map.fitBounds(b, { padding: 70, maxZoom: 14, duration: 600 });
  }

  // focusId -> flyTo + highlight + open (before 'load', the load handler does it)
  useEffect(() => {
    const map = mapRef.current; if (!map || !map.loaded()) return;
    if (!focusId) { for (const [, m] of markersRef.current) m.getElement().classList.remove('qc-map__marker--active'); return; }
    focusOn(focusId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  // 3D toggle
  useEffect(() => { const map = mapRef.current; if (!map) return; map.easeTo({ pitch: is3d ? 55 : 0, duration: 600 }); }, [is3d]);

  if (offline || failed) {
    return (
      <div className={`qc-map qc-map--message ${className}`} role="status">
        <p>{offline ? 'Sin conexión: el mapa necesita internet para OpenFreeMap.' : 'No se pudo cargar el mapa.'}</p>
        <p className="qc-map__notice">{GUIDE_NOTE}</p>
      </div>
    );
  }

  return (
    <div className={`qc-map qc-map--immersive ${className}`}>
      <div ref={containerRef} className="qc-map__canvas" role="application" aria-label="Mapa de destinos" />
      {/* filters + count + 3D */}
      <div className="qc-map__controls">
        <span className="qc-map__count">{filtered.length} lugar(es)</span>
        <button type="button" className={!activeCategory ? 'is-active' : ''} onClick={() => setCategory(null)}>Todas</button>
        {CATEGORIES.filter((c) => destinos.some((d) => d.category === c)).map((c) => (
          <button key={c} type="button" className={activeCategory === c ? 'is-active' : ''} onClick={() => setCategory(c)}>{CATEGORIA_LABELS[c as DestinationCategory]}</button>
        ))}
        <button type="button" className={is3d ? 'is-active' : ''} onClick={() => setIs3d((v) => !v)} aria-pressed={is3d}>3D</button>
      </div>
      <p className="qc-map__notice">{GUIDE_NOTE} Conexiones de referencia. OpenFreeMap · © OpenStreetMap. Ubicaciones no confirmadas marcadas.</p>
    </div>
  );
}

export const QUIBDO_CENTER_NAME_SAFE = 'quibdo';
export type { SideListProps };

function webgl2Supported(): boolean { try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; } }
function norm(s: string): string { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function esc(s: string): string { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c); }
