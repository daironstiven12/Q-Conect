import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPinOff } from 'lucide-react';
import { MAP_STYLE_URL, QUIBDO_CENTER } from '../../../mocks/destinos';

try {
  maplibregl.setWorkerUrl('/maplibre-worker-patched.mjs');
} catch {
  /* already set by the public map */
}

function webgl2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/**
 * Small location preview for the management forms (independent from the public
 * map). With `onPick`, clicking the map proposes coordinates.
 */
export function MapPreview({ lat, lng, onPick, label }: { lat: number | null; lng: number | null; onPick?: (lat: number, lng: number) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const pickRef = useRef(onPick);
  const [failed, setFailed] = useState(() => typeof navigator !== 'undefined' && (!navigator.onLine || !webgl2()));
  useEffect(() => {
    pickRef.current = onPick;
  });

  useEffect(() => {
    if (failed || !box.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({ container: box.current, style: MAP_STYLE_URL, center: QUIBDO_CENTER, zoom: 11, attributionControl: { compact: true }, cooperativeGestures: true });
    } catch {
      window.setTimeout(() => setFailed(true), 0);
      return;
    }
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('click', (e) => pickRef.current?.(Number(e.lngLat.lat.toFixed(6)), Number(e.lngLat.lng.toFixed(6))));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [failed]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lat === null || lng === null) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) markerRef.current = new maplibregl.Marker({ color: '#006341' }).setLngLat([lng, lat]).addTo(map);
    else markerRef.current.setLngLat([lng, lat]);
    map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 13), duration: 500 });
  }, [lat, lng]);

  if (failed)
    return (
      <div className="gx-map gx-map--off" role="note">
        <MapPinOff size={22} aria-hidden="true" />
        <p>Vista previa del mapa no disponible (sin conexión o sin WebGL). Puedes escribir las coordenadas manualmente.</p>
      </div>
    );

  return (
    <figure className="gx-map">
      <div ref={box} className="gx-map__canvas" role="img" aria-label={label} />
      <figcaption className="gx-map__cap">
        {lat === null || lng === null ? 'Sin coordenadas registradas.' : `Punto: ${lat.toFixed(5)}, ${lng.toFixed(5)}.`}
        {onPick && ' Haz clic en el mapa para proponer la ubicación (usa Ctrl + rueda para el zoom).'}
      </figcaption>
    </figure>
  );
}
