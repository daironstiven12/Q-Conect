import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPinOff } from 'lucide-react';
import { MAP_STYLE_URL, QUIBDO_CENTER } from '../../mocks/destinos';

export interface MiniMapPoint {
  id: string;
  nombre: string;
  latitud: number;
  longitud: number;
}

try {
  maplibregl.setWorkerUrl('/maplibre-worker-patched.mjs');
} catch {
  /* el mapa público puede haberlo registrado */
}

function webgl2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Mini mapa de lugares con coordenadas registradas; carga diferida; sin coordenadas inventadas. */
export function MiniMapaDestinos({
  puntos,
  label = 'Mapa de lugares con coordenadas',
}: {
  puntos: MiniMapPoint[];
  label?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(
    () => typeof navigator !== 'undefined' && (!navigator.onLine || !webgl2()),
  );

  useEffect(() => {
    if (failed || !box.current) return;
    let map: maplibregl.Map;
    let markers: maplibregl.Marker[] = [];
    try {
      map = new maplibregl.Map({
        container: box.current,
        style: MAP_STYLE_URL,
        center: QUIBDO_CENTER,
        zoom: 10,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
    } catch {
      const timer = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(timer);
    }
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    if (puntos.length > 0) {
      for (const punto of puntos) {
        const marker = new maplibregl.Marker({ color: '#164B35' })
          .setLngLat([punto.longitud, punto.latitud])
          .setPopup(new maplibregl.Popup({ offset: 24 }).setText(punto.nombre))
          .addTo(map);
        markers.push(marker);
      }
      if (puntos.length === 1) {
        const [punto] = puntos;
        if (punto) map.easeTo({ center: [punto.longitud, punto.latitud], zoom: 13, duration: 0 });
      } else {
        const bounds = new maplibregl.LngLatBounds();
        for (const punto of puntos) bounds.extend([punto.longitud, punto.latitud]);
        map.fitBounds(bounds, { padding: 32, maxZoom: 14, duration: 0 });
      }
    }

    return () => {
      for (const marker of markers) marker.remove();
      markers = [];
      map.remove();
    };
  }, [failed, puntos]);

  if (failed)
    return (
      <div className="qc-k2-mapa-off" role="note">
        <MapPinOff size={22} aria-hidden="true" />
        <p>
          Mapa no disponible (sin conexión o sin WebGL). Las coordenadas registradas siguen
          disponibles en los listados.
        </p>
      </div>
    );

  return (
    <figure className="qc-k2-mapa">
      <div ref={box} className="qc-k2-mapa__canvas" role="img" aria-label={label} />
      <figcaption className="qc-k2-mapa__cap">
        {puntos.length} lugar{puntos.length === 1 ? '' : 'es'} con coordenadas. Ctrl + rueda para el
        zoom.
      </figcaption>
    </figure>
  );
}
