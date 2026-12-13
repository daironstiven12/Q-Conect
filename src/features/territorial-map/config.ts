import { MAP_STYLE_URL, QUIBDO_CENTER, QUIBDO_ZOOM } from '../../mocks/destinos';

/**
 * Configuración del mapa territorial. El municipio de referencia (Quibdó) se busca en el
 * backend por su código DIVIPOLA y define la zona de exploración inicial.
 */
export const DEFAULT_REFERENCE_DIVIPOLA = '27001'; // Quibdó

/**
 * Vista inicial de la cámara, compartida con el mapa anterior. No es un lugar: solo se usa
 * mientras no haya puntos con coordenadas que encuadrar.
 */
export const INITIAL_VIEW = { center: QUIBDO_CENTER, zoom: QUIBDO_ZOOM } as const;
export const BASEMAP_STYLE_URL = MAP_STYLE_URL;

/** Zoom al centrar un lugar seleccionado. */
export const FOCUS_ZOOM = 17;
/**
 * Agrupación nativa de MapLibre. Hasta el zoom 17 los destinos a pocos metros siguen agrupados:
 * Catedral y La Feria están a unos 60 m, unos 50 px en el zoom 17 y 100 px en el 18.
 * El radio, en píxeles, cubre medio marcador (26 px) más un grupo (hasta 32 px): así un
 * marcador suelto nunca tapa un grupo vecino.
 */
export const CLUSTER_MAX_ZOOM = 17;
export const CLUSTER_RADIUS = 60;

/**
 * Alrededores de Quibdó: destinos de otros municipios a menos de esta distancia en línea recta
 * de algún lugar de Quibdó con coordenadas. Solo afecta a la vista inicial.
 */
export const SURROUNDINGS_RADIUS_KM = 40;
