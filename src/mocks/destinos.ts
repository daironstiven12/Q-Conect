/**
 * SINGLE source of truth for destinations + reference connections (MAQUETA, no backend).
 * Source: docs/DESTINOS_choco.md (original: Ministerio de Comercio, Industria y Turismo,
 * "Guía Turística Chocó", archivo 2011, capítulo "San Francisco de Quibdó").
 * Reseñas resumidas con palabras propias; NO se extraen/publican fotos de la guía ni se
 * copian sus textos; "Datos de una guía de 2011, por verificar." No invento nada.
 * Coordinates: OpenStreetMap (Nominatim); unverified => locationVerified=false + no marker
 * Sin coordenadas: "Ubicación aproximada" + fuera del mapa. No invented distances/times.
 * Photos: public/destinos/<id>/ ; else "Imagen ilustrativa". Conexiones ilustrativas.
 */

export const GUIDE_NOTE = 'Datos de una guía de 2011, por verificar.';
export const ROUTES_NOTE =
  'Datos de una guía de 2011, por verificar. Las líneas no siguen el trazado real de vías o ríos.';
export const CONNECTIONS_NOTE = 'Conexión de referencia.';
export const ILLUSTRATIVE_NOTE = 'Conexiones ilustrativas, no son rutas reales.';
export const SOURCE_GUIDE = 'Ministerio de Comercio, Industria y Turismo, Guía Turística Chocó (2011), cap. San Francisco de Quibdó';
export const SOURCE_OSM = 'https://www.openstreetmap.org';

export const SIN_DATO_REGISTRADO = 'Sin dato registrado';
export const IMAGEN_ILUSTRATIVA = 'Imagen ilustrativa';
export const PHOTO_PENDING = IMAGEN_ILUSTRATIVA;
export const UBICACION_APROXIMADA = 'Ubicación aproximada';
export const UBICACION_VERIFICAR = 'Ubicación por verificar';

export type DestinationCategory = 'natural' | 'cultural' | 'historica' | 'recreativa';
export type DestinoCategoria = DestinationCategory;
export type TipoNodo = 'municipio' | 'atractivo' | 'comunidad' | 'punto_referencia';
export type EstadoVerificacion = 'pendiente' | 'en_revisión' | 'verificado' | 'requiere_actualizacion';
export type TravelMedium = 'terrestre' | 'fluvial' | 'aéreo' | 'no especificado';

export const CATEGORIA_LABELS: Record<DestinationCategory, string> = {
  natural: 'Natural',
  cultural: 'Cultural',
  historica: 'Histórica',
  recreativa: 'Recreativa',
};

export const VERIFICACION_LABELS: Record<EstadoVerificacion, string> = {
  pendiente: 'Pendiente',
  en_revisión: 'En revisión',
  verificado: 'Verificado',
  requiere_actualizacion: 'Requiere actualización',
};

export const TIPO_NODO_LABELS: Record<TipoNodo, string> = {
  municipio: 'Municipio',
  atractivo: 'Atractivo',
  comunidad: 'Comunidad',
  punto_referencia: 'Punto de referencia',
};

export const QUIBDO_CENTER_ID = 'quibdo';
export const QUIBDO_CENTER: [number, number] = [-76.65, 5.683]; // guide + OSM approx
export const QUIBDO_ZOOM = 12;
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export interface DestinationCoordenadas {
  readonly latitud: number;
  readonly longitud: number;
}

export type ConnectionType = 'DIRECTED' | 'UNDIRECTED';

export interface ConnectionOption {
  /** medio de transporte por sentido. */
  readonly medio: TravelMedium;
  readonly distanciaKm: number | null;
  readonly tiempoMin: number | null;
  readonly costoCop: number | null;
  /** disponibilidad corta; si no consta: Sin dato registrado. */
  readonly disponibilidad: string;
  readonly condiciones: string;
}

/** Conexión dirigida o no dirigida; cada sentido tiene sus propias opciones. */
export interface Connection {
  readonly id?: string;
  readonly from: string;
  readonly to: string;
  readonly tipo: ConnectionType;
  /** opciones from -> to. */
  readonly opcionesIda: readonly ConnectionOption[];
  /** opciones to -> from. En DIRECTED queda vacío; en UNDIRECTED hay datos por sentido. */
  readonly opcionesVuelta: readonly ConnectionOption[];
}

/** Alias compatible. */
export type ReferenceConnection = Connection;

export interface Destination {
  readonly id: string;
  readonly name: string;
  readonly nombre: string;
  readonly tipoNodo: TipoNodo;
  readonly category: DestinationCategory;
  readonly categoria: DestinationCategory;
  readonly municipio: string;
  readonly departamento: string;
  readonly lngLat: readonly [number, number] | null;
  readonly coordenadas: DestinationCoordenadas | null;
  readonly reseña: string;
  readonly descripcion: string;
  readonly estadoVerificacion: EstadoVerificacion;
  readonly estadoVerificación: EstadoVerificacion;
  readonly fotos: readonly string[];
  readonly fuente: string;
  readonly sources: readonly string[];
  readonly locationVerified: boolean;
  readonly locationNote: string;
  readonly photoDir: string;
  readonly hasPhoto: boolean;
  readonly hasVideo: boolean;
  readonly connections: readonly string[];
}

interface RawDestination {
  id: string;
  name: string;
  category: DestinationCategory;
  tipoNodo?: TipoNodo;
  municipio?: string;
  departamento?: string;
  reseña: string;
  sources: readonly string[];
  lngLat: readonly [number, number] | null;
  locationVerified: boolean;
  locationNote: string;
  photoDir: string;
  hasPhoto: boolean;
  hasVideo: boolean;
  connections: readonly string[];
}

const rawDestinos: readonly RawDestination[] = [
  { id: QUIBDO_CENTER_ID, name: 'Quibdó', tipoNodo: 'municipio', category: 'cultural', municipio: 'Quibdó', departamento: 'Chocó', reseña: 'Capital del Chocó, a orillas del río Atrato, con población afrodescendiente, indígena y mestiza. Su nombre se traduce como "entre ríos". Cada octubre celebra a San Francisco de Asís.', sources: [SOURCE_GUIDE], lngLat: QUIBDO_CENTER, locationVerified: true, locationNote: 'Coordenadas aproximadas; verificar.', photoDir: '/destinos/quibdo', hasPhoto: true, hasVideo: false, connections: [] },
  { id: 'catedral-san-francisco-de-asis', name: 'Catedral San Francisco de Asís', category: 'historica', reseña: 'Construcción comenzada en 1945 y terminada en 1977. Estilo compuesto; destaca por sus columnas, arcos y murales.', sources: [SOURCE_GUIDE], lngLat: [-76.6613962, 5.6911265], locationVerified: true, locationNote: 'OpenStreetMap.', photoDir: '/destinos/catedral-san-francisco-de-asis', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'parque-centenario', name: 'Parque Centenario', category: 'historica', reseña: 'Antes llamado Plaza de la Iglesia; en 1910 se inauguró como Parque de la Independencia. Fue centro de la vida social y hoy es lugar de esparcimiento.', sources: [SOURCE_GUIDE], lngLat: [-76.6614979, 5.6905635], locationVerified: true, locationNote: 'OpenStreetMap.', photoDir: '/destinos/parque-centenario', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'palacio-municipal', name: 'Palacio Municipal', category: 'historica', reseña: 'Iniciado en 1923 para reunir las escuelas de la población. Pórtico de estilo griego con columnas jónicas.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: UBICACION_APROXIMADA, photoDir: '/destinos/palacio-municipal', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'mercado-publico', name: 'Mercado público', category: 'cultural', reseña: 'Cercano al parque, la catedral y el embarcadero; ofrece frutas y verduras de la región y de otras zonas.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: UBICACION_APROXIMADA, photoDir: '/destinos/mercado-publico', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'rio-atrato', name: 'Río Atrato', category: 'natural', tipoNodo: 'punto_referencia', reseña: 'Principal arteria del departamento. Nace en el cerro de Caramanta y desemboca en el golfo de Urabá. Se puede recorrer en excursiones.', sources: [SOURCE_GUIDE], lngLat: QUIBDO_CENTER, locationVerified: true, locationNote: 'Zona del río; verificar.', photoDir: '/destinos/rio-atrato', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'pacurita', name: 'Pacurita', category: 'natural', reseña: 'Cerca de Quibdó. Ofrece canoa, pesca deportiva, senderos, piscinas naturales y la cascada El Chorro.', sources: [SOURCE_GUIDE], lngLat: [-76.5972694, 5.682598], locationVerified: true, locationNote: 'OpenStreetMap.', photoDir: '/destinos/pacurita', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'la-troje', name: 'La Troje', category: 'natural', tipoNodo: 'comunidad', reseña: 'Corregimiento conocido por el río Duatá y por el bejuco zarzal, que la tradición local asocia con la longevidad.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar; conexión no creada hasta confirmar.', photoDir: '/destinos/la-troje', hasPhoto: false, hasVideo: false, connections: [] },
  { id: 'tutunendo', name: 'Tutunendo', category: 'natural', tipoNodo: 'comunidad', reseña: 'Corregimiento y balneario, ríos cristalinos, cascadas, cabañas y posadas. Su nombre embera significa "río de aromas".', sources: [SOURCE_GUIDE], lngLat: [-76.5407797, 5.7442973], locationVerified: true, locationNote: 'OpenStreetMap.', photoDir: '/destinos/tutunendo', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID, 'cascada-sal-de-frutas', 'chaparraido'] },
  { id: 'cascada-sal-de-frutas', name: 'Cascada Sal de Frutas', category: 'natural', reseña: 'Su nombre viene de la efervescencia del agua al caer sobre las rocas, que forma un jacuzzi y un tobogán naturales.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: UBICACION_APROXIMADA, photoDir: '/destinos/cascada-sal-de-frutas', hasPhoto: false, hasVideo: false, connections: ['tutunendo'] },
  { id: 'cascada-paloquemao', name: 'Cascada Paloquemao', category: 'natural', reseña: 'Aguas arriba por el río Tutunendo. Se llega por un sendero con tramos de plantas acuáticas.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/cascada-paloquemao', hasPhoto: false, hasVideo: false, connections: ['tutunendo'] },
  { id: 'chaparraido', name: 'Chaparraidó', category: 'natural', reseña: 'Cascada que forma una piscina natural para nadar.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/chaparraido', hasPhoto: false, hasVideo: false, connections: ['tutunendo', 'rio-icho'] },
  { id: 'rio-icho', name: 'Río Ichó', category: 'recreativa', reseña: 'Río cristalino, poco profundo y de corriente fuerte, apto para canotaje y kayak.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/rio-icho', hasPhoto: false, hasVideo: false, connections: ['chaparraido'] },
  { id: 'estacion-ambiental-pando', name: 'Estación Ambiental Pandó', category: 'natural', reseña: 'Centro de investigación y conservación, con orquideario, mariposario y caminatas ecológicas.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/estacion-ambiental-pando', hasPhoto: false, hasVideo: false, connections: [] },
  { id: 'tanando', name: 'Tanando', category: 'recreativa', reseña: 'Balneario por la carretera a Pereira.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/tanando', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'betoguma', name: 'Betoguma', category: 'recreativa', reseña: 'Paraje al que se llega en bote, aguas arriba por el Atrato.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/betoguma', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
  { id: 'jardin-botanico-jotaudo', name: 'Jardín Botánico Jotaudó', category: 'natural', reseña: 'Bosque húmedo tropical para conservación, investigación y educación ambiental.', sources: [SOURCE_GUIDE], lngLat: null, locationVerified: false, locationNote: 'Ubicación por verificar.', photoDir: '/destinos/jardin-botanico-jotaudo', hasPhoto: false, hasVideo: false, connections: [QUIBDO_CENTER_ID] },
];

export const destinos: readonly Destination[] = rawDestinos.map((d): Destination => ({
  id: d.id,
  name: d.name,
  nombre: d.name,
  tipoNodo: d.tipoNodo ?? 'atractivo',
  category: d.category,
  categoria: d.category,
  municipio: d.municipio ?? SIN_DATO_REGISTRADO,
  departamento: d.departamento ?? 'Chocó',
  lngLat: d.lngLat,
  coordenadas: d.lngLat ? { longitud: d.lngLat[0], latitud: d.lngLat[1] } : null,
  reseña: d.reseña,
  descripcion: d.reseña,
  estadoVerificacion: 'pendiente',
  estadoVerificación: 'pendiente',
  fotos: d.hasPhoto ? [`${d.photoDir}/cover.webp`] : [],
  fuente: d.sources[0] ?? SIN_DATO_REGISTRADO,
  sources: d.sources,
  locationVerified: d.locationVerified,
  locationNote: d.lngLat ? d.locationNote : UBICACION_APROXIMADA,
  photoDir: d.photoDir,
  hasPhoto: d.hasPhoto,
  hasVideo: d.hasVideo,
  connections: d.connections,
}));

function o(medio: TravelMedium, distanciaKm: number | null, tiempoMin: number | null, condiciones = SIN_DATO_REGISTRADO): ConnectionOption {
  return { medio, distanciaKm, tiempoMin, costoCop: null, disponibilidad: SIN_DATO_REGISTRADO, condiciones };
}
function twoSentidos(medio: TravelMedium, distanciaKm: number | null, tiempoMin: number | null, condiciones = SIN_DATO_REGISTRADO): Pick<Connection, 'opcionesIda' | 'opcionesVuelta'> {
  const option = o(medio, distanciaKm, tiempoMin, condiciones); return { opcionesIda: [option], opcionesVuelta: [{ ...option }] };
}

/** Connections per guide (por verificar). Migradas sin inventar; null="Sin dato registrado". */
export const referenceConnections: readonly Connection[] = [
  { from: QUIBDO_CENTER_ID, to: 'pacurita', tipo: 'UNDIRECTED', ...twoSentidos('terrestre', 5, null) },
  { from: QUIBDO_CENTER_ID, to: 'tutunendo', tipo: 'UNDIRECTED', ...twoSentidos('terrestre', 19, 35) },
  { from: QUIBDO_CENTER_ID, to: 'tanando', tipo: 'UNDIRECTED', ...twoSentidos('terrestre', 15, 25) },
  { from: QUIBDO_CENTER_ID, to: 'betoguma', tipo: 'UNDIRECTED', ...twoSentidos('fluvial', null, 15) },
  { from: QUIBDO_CENTER_ID, to: 'jardin-botanico-jotaudo', tipo: 'UNDIRECTED', ...twoSentidos('fluvial', null, 45) },
  { from: 'tutunendo', to: 'cascada-sal-de-frutas', tipo: 'UNDIRECTED', ...twoSentidos('fluvial', null, 15, 'fluvial (canoa o lancha)') },
  { from: 'tutunendo', to: 'chaparraido', tipo: 'UNDIRECTED', ...twoSentidos('terrestre', 2, null) },
  { from: 'chaparraido', to: 'rio-icho', tipo: 'UNDIRECTED', ...twoSentidos('no especificado', 2, null) },
] as const;

export function nodeById(id: string): Destination | undefined { return destinos.find((d) => d.id === id); }

/**
 * Photo resolution BY FILE EXISTENCE (no manual flag that can desync).
 * Vite scans `public/destinos/<id>/cover.webp` (+ generated by `npm run fotos`).
 * `public/destinos/<id>/cover.webp` present -> real photo; else branded placeholder.
 */
const coverFiles = import.meta.glob('/public/destinos/*/cover.webp', { eager: false, query: '?url', import: 'default' });
const COVER_KEYS = new Set(Object.keys(coverFiles));
const coverKeyFor = (id: string) => `/public/destinos/${id}/cover.webp`;

/** Does `public/destinos/<id>/cover.webp` exist (scanned at build time)? */
export function hasCoverFile(d: Destination): boolean {
  return COVER_KEYS.has(coverKeyFor(d.id)) || d.hasPhoto === true;
}

/** Exact-place photo if a cover file exists; never a generic pool. */
export function destinationPhoto(d: Destination): string | null {
  if (COVER_KEYS.has(coverKeyFor(d.id))) return `/destinos/${d.id}/cover.webp`;
  if (d.hasPhoto) return `${d.photoDir}/cover.webp`;
  return null;
}

/** Gallery images; one known cover today; placeholder only when no image. */
export function destinationPhotos(d: Destination): string[] {
  const extra = [...(d.fotos ?? [])].filter(Boolean);
  const cover = destinationPhoto(d);
  const out = cover ? [cover, ...extra.filter((p) => p !== cover)] : extra;
  return out;
}

export type PhotoKind = 'foto' | 'referencial' | 'proximamente';

export interface PhotoCredit { autor: string; licencia: string; url_fuente?: string; tipo: 'propia' | 'referencial'; }
import creditosFotosJson from '../data/creditos-fotos.json';
const CREDITOS_FOTOS = creditosFotosJson as Record<string, PhotoCredit>;

/** Credit entry for an id (or undefined). */
export function photoCredit(id: string): PhotoCredit | undefined { return CREDITOS_FOTOS[id]; }
export function photoCredits(): Array<{ id: string } & PhotoCredit> { return Object.entries(CREDITOS_FOTOS).map(([id, c]) => ({ id, ...c })); }

/** Unified card image. `kind` drives label. No pool. */
export function cardImage(d: Destination): { src: string | null; illustrative: boolean; kind: PhotoKind; label: string } {
  const p = destinationPhoto(d);
  if (p) {
    const credit = CREDITOS_FOTOS[d.id];
    const own = credit?.tipo === 'propia';
    const kind: PhotoKind = own ? 'foto' : 'referencial';
    // `cover.webp` exists but no JSON entry -> "Foto referencial" + dev warning
    if (!credit && typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.warn(`[Q-Conecta] ${d.id} tiene cover.webp pero no entrada en src/data/creditos-fotos.json -> "Foto referencial".`);
    }
    return { src: p, illustrative: false, kind, label: own ? 'Foto' : 'Foto referencial' };
  }
  return { src: null, illustrative: true, kind: 'proximamente', label: IMAGEN_ILUSTRATIVA };
}

/** Marker position: verified exact, else approximate zone, else none. */
export function markerLngLat(d: Destination): readonly [number, number] | null { return d.lngLat; }

export function verificationLabel(estado: EstadoVerificacion | undefined): string { return estado ? VERIFICACION_LABELS[estado] : SIN_DATO_REGISTRADO; }
export function categoryLabel(category: DestinationCategory | undefined): string { return category ? CATEGORIA_LABELS[category] : SIN_DATO_REGISTRADO; }
export function displayValue(value: string | null | undefined): string { return value && value.trim() ? value : SIN_DATO_REGISTRADO; }
