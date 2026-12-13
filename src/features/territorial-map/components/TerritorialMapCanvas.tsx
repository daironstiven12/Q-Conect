import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  BASEMAP_STYLE_URL,
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS,
  FOCUS_ZOOM,
  INITIAL_VIEW,
} from '../config';
import { toFeatureCollection } from '../model/geojson';
import type { MapPlace } from '../model/types';
import { PlaceMarker } from './PlaceMarker';

// Mismo worker parcheado que usa el mapa existente.
try {
  maplibregl.setWorkerUrl('/maplibre-worker-patched.mjs');
} catch {
  // Si ya se configuró, MapLibre conserva el valor anterior.
}

const SOURCE_ID = 'qc-places';
const LAYER_CLUSTER_SHADOW = 'qc-places-cluster-shadow';
const LAYER_CLUSTERS = 'qc-places-clusters';
const LAYER_CLUSTER_COUNT = 'qc-places-cluster-count';
/** Encuadre de una zona: no se acerca tanto que se pierda el contexto. */
const FRAMING_MAX_ZOOM = 14;

// Verde institucional de Q-Conecta para los grupos, con borde blanco.
const CLUSTER_COLOR = '#006341';
const CLUSTER_STROKE = '#ffffff';

type LngLat = [number, number];

export interface MapFraming {
  /** Un cambio de clave vuelve a encuadrar los lugares indicados. */
  readonly key: string;
  readonly places: readonly MapPlace[];
}

export interface TerritorialMapCanvasProps {
  /** Lugares filtrados; los que tienen coordenadas se agrupan según el zoom. */
  places: readonly MapPlace[];
  /** Lugares que se dibujan siempre sueltos: el seleccionado y los extremos de un recorrido. */
  pinned: readonly MapPlace[];
  selectedNodeId: number | null;
  routeNodeIds: ReadonlySet<number>;
  framing: MapFraming;
  onSelect: (nodeId: number | null) => void;
  className?: string;
}

function toLngLat(place: MapPlace): LngLat | null {
  return place.coordinates ? [place.coordinates.longitude, place.coordinates.latitude] : null;
}

function framingPadding(): maplibregl.PaddingOptions {
  // Deja sitio a los marcadores (52 px), a los controles de la derecha y a la leyenda.
  return window.innerWidth < 576
    ? { top: 56, right: 56, bottom: 56, left: 40 }
    : { top: 80, right: 110, bottom: 90, left: 80 };
}

/**
 * Mapa MapLibre. Los grupos son capas nativas de una fuente GeoJSON con `cluster`; los lugares
 * sueltos son marcadores HTML (fotografía o icono) que se sincronizan con los puntos no
 * agrupados que la fuente tiene cargados, como recomienda MapLibre para clústeres con HTML.
 */
export default function TerritorialMapCanvas({
  places,
  pinned,
  selectedNodeId,
  routeNodeIds,
  framing,
  onSelect,
  className = '',
}: TerritorialMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef(new Map<number, maplibregl.Marker>());
  const onSelectRef = useRef(onSelect);
  const pinnedRef = useRef(pinned);
  const framingRef = useRef(framing);
  const placesByIdRef = useRef(new Map<number, MapPlace>());
  const [ready, setReady] = useState(false);
  // Elementos de los marcadores visibles; React monta en ellos el contenido con portales.
  const [slots, setSlots] = useState<ReadonlyMap<number, HTMLElement>>(new Map());

  const pinnedIds = useMemo(() => new Set(pinned.map((place) => place.nodeId)), [pinned]);
  const placesById = useMemo(
    () => new Map([...places, ...pinned].map((place) => [place.nodeId, place])),
    [places, pinned],
  );
  const collection = useMemo(() => toFeatureCollection(places, pinnedIds), [places, pinnedIds]);

  useEffect(() => {
    onSelectRef.current = onSelect;
    pinnedRef.current = pinned;
    framingRef.current = framing;
    placesByIdRef.current = placesById;
  }, [onSelect, pinned, framing, placesById]);

  /** Crea o retira marcadores para que coincidan con los puntos sueltos y los fijados. */
  const syncMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map?.getSource(SOURCE_ID) || !map.isSourceLoaded(SOURCE_ID)) return;
    const wanted = new Map<number, LngLat>();
    for (const feature of map.querySourceFeatures(SOURCE_ID)) {
      if (feature.properties?.cluster || feature.geometry.type !== 'Point') continue;
      const nodeId = Number(feature.properties?.nodeId);
      const [longitude, latitude] = feature.geometry.coordinates;
      if (Number.isFinite(nodeId) && longitude !== undefined && latitude !== undefined)
        wanted.set(nodeId, [longitude, latitude]);
    }
    for (const place of pinnedRef.current) {
      const lngLat = toLngLat(place);
      if (lngLat) wanted.set(place.nodeId, lngLat);
    }

    const markers = markersRef.current;
    let changed = false;
    for (const [nodeId, marker] of markers) {
      if (wanted.has(nodeId)) continue;
      marker.remove();
      markers.delete(nodeId);
      changed = true;
    }
    for (const [nodeId, lngLat] of wanted) {
      if (markers.has(nodeId)) continue;
      const element = document.createElement('div');
      element.className = 'qc-tmarker-slot';
      markers.set(nodeId, new maplibregl.Marker({ element }).setLngLat(lngLat).addTo(map));
      changed = true;
    }
    if (changed) {
      setSlots(new Map([...markers].map(([nodeId, marker]) => [nodeId, marker.getElement()])));
    }
  }, []);

  /** Encuadra los lugares con coordenadas; sin ninguno vuelve a la vista inicial de Quibdó. */
  const frame = useCallback((target: readonly MapPlace[]) => {
    const map = mapRef.current;
    if (!map) return;
    const points = target.flatMap((place) => {
      const lngLat = toLngLat(place);
      return lngLat ? [lngLat] : [];
    });
    if (points.length === 0) {
      map.easeTo({
        center: [INITIAL_VIEW.center[0], INITIAL_VIEW.center[1]],
        zoom: INITIAL_VIEW.zoom,
      });
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    for (const point of points) bounds.extend(point);
    map.fitBounds(bounds, {
      padding: framingPadding(),
      maxZoom: FRAMING_MAX_ZOOM,
      duration: 700,
    });
  }, []);

  // Crea el mapa una sola vez; un fallo de WebGL o del estilo lo recoge el límite de errores.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const markers = markersRef.current;
    const map = new maplibregl.Map({
      container,
      style: BASEMAP_STYLE_URL,
      center: [INITIAL_VIEW.center[0], INITIAL_VIEW.center[1]],
      zoom: INITIAL_VIEW.zoom,
      attributionControl: { compact: true },
      cooperativeGestures: true,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');

    // Botón para volver al encuadre de Quibdó y sus alrededores.
    const homeButton = document.createElement('button');
    homeButton.type = 'button';
    homeButton.className = 'qc-tmap-home';
    homeButton.title = 'Volver a Quibdó y alrededores';
    homeButton.setAttribute('aria-label', 'Volver a Quibdó y alrededores');
    // Icono fijo (casa) definido aquí; no contiene datos externos.
    homeButton.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>';
    homeButton.addEventListener('click', () => frame(framingRef.current.places));
    map.addControl(
      {
        onAdd: () => {
          const group = document.createElement('div');
          group.className = 'maplibregl-ctrl maplibregl-ctrl-group';
          group.appendChild(homeButton);
          return group;
        },
        onRemove: () => homeButton.parentElement?.remove(),
      },
      'top-right',
    );

    map.on('load', () => {
      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
        clusterRadius: CLUSTER_RADIUS,
      });
      // Tamaño moderado según la cantidad agrupada: 2-4, 5-9, 10-24 y 25 o más.
      const radius: maplibregl.ExpressionSpecification = [
        'step',
        ['get', 'point_count'],
        19,
        5,
        22,
        10,
        25,
        25,
        29,
      ];
      map.addLayer({
        id: LAYER_CLUSTER_SHADOW,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#0e352b',
          'circle-radius': ['+', radius, 3],
          'circle-blur': 0.7,
          'circle-opacity': 0.35,
          'circle-translate': [0, 3],
        },
      });
      map.addLayer({
        id: LAYER_CLUSTERS,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': CLUSTER_COLOR,
          'circle-radius': radius,
          'circle-stroke-width': 3,
          'circle-stroke-color': CLUSTER_STROKE,
        },
      });
      map.addLayer({
        id: LAYER_CLUSTER_COUNT,
        type: 'symbol',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 15,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': CLUSTER_STROKE },
      });

      // Al pulsar un grupo se acerca hasta el zoom en que MapLibre lo separa.
      map.on('click', LAYER_CLUSTERS, async (event) => {
        const feature = event.features?.[0];
        const clusterId = Number(feature?.properties?.cluster_id);
        const source = map.getSource<maplibregl.GeoJSONSource>(SOURCE_ID);
        if (!feature || !source || !Number.isFinite(clusterId) || feature.geometry.type !== 'Point')
          return;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const [longitude, latitude] = feature.geometry.coordinates;
        if (longitude === undefined || latitude === undefined) return;
        map.easeTo({ center: [longitude, latitude], zoom, duration: 650 });
      });
      map.on('mouseenter', LAYER_CLUSTERS, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', LAYER_CLUSTERS, () => (map.getCanvas().style.cursor = ''));
      map.on('render', syncMarkers);
      setReady(true);
    });

    return () => {
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [frame, syncMarkers]);

  // Datos nuevos: se reemplaza la fuente sin recrear el mapa; los marcadores se resincronizan.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.getSource<maplibregl.GeoJSONSource>(SOURCE_ID)?.setData(collection);
    syncMarkers();
  }, [ready, collection, pinned, syncMarkers]);

  // Encuadre: al cargar y cuando cambia la zona o se consulta un recorrido.
  useEffect(() => {
    if (ready) frame(framingRef.current.places);
  }, [ready, framing.key, frame]);

  // Selección: centra el lugar si tiene coordenadas. No se repite al cambiar los filtros.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || selectedNodeId === null) return;
    const place = placesByIdRef.current.get(selectedNodeId);
    const lngLat = place ? toLngLat(place) : null;
    if (!lngLat) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // En tabletas y móviles la tarjeta ocupa la mitad inferior: el lugar se muestra más arriba.
    const narrow = window.innerWidth < 992;
    map.flyTo({
      center: lngLat,
      offset: [0, narrow ? -Math.round(map.getContainer().clientHeight * 0.25) : 0],
      zoom: Math.max(map.getZoom(), FOCUS_ZOOM),
      duration: reduceMotion ? 0 : 900,
      essential: true,
    });
  }, [ready, selectedNodeId]);

  // El marcador seleccionado y los extremos del recorrido quedan por encima de los demás.
  useEffect(() => {
    for (const [nodeId, element] of slots) {
      element.classList.toggle('is-selected', nodeId === selectedNodeId);
      element.classList.toggle('is-route', routeNodeIds.has(nodeId));
    }
  }, [slots, selectedNodeId, routeNodeIds]);

  const handleSelect = useCallback((nodeId: number) => onSelectRef.current(nodeId), []);

  return (
    <div className={`qc-map qc-map--immersive ${className}`}>
      <div
        ref={containerRef}
        className="qc-map__canvas"
        role="application"
        aria-label="Mapa de destinos turísticos"
      />
      {[...slots].map(([nodeId, element]) => {
        const place = placesById.get(nodeId);
        return place
          ? createPortal(
              <PlaceMarker
                place={place}
                selected={nodeId === selectedNodeId}
                routeEnd={routeNodeIds.has(nodeId)}
                onSelect={handleSelect}
              />,
              element,
              String(nodeId),
            )
          : null;
      })}
    </div>
  );
}
