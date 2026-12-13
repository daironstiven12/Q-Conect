/**
 * DEMO dataset for the management module (frontend only, nothing persisted).
 * Built from the project's existing static data (src/mocks/destinos.ts: 2011
 * tourism guide + OpenStreetMap coordinates) plus a few demo municipalities
 * without coordinates. Not official, verified information.
 */
import { QUIBDO_CENTER_ID, destinos as guia, referenceConnections, type TravelMedium } from '../../../mocks/destinos';
import type {
  Categoria,
  Conexion,
  Departamento,
  Destino,
  FotoNodo,
  MedioTransporte,
  Municipio,
  Nodo,
  OpcionTransporte,
  TipoNodo,
} from './types';

export const DEMO_NOTICE = 'Datos demostrativos basados en una guía turística de 2011. No es información oficial verificada.';

const SEED_AT = new Date().toISOString();

export const departamentos: Departamento[] = [{ id: 'dep-27', codigo: '27', nombre: 'Chocó' }];

/** transport_modes seed (database/Q_Conecta_schema_inicial.sql). */
export const mediosSeed: MedioTransporte[] = [
  { id: 'medio-land', codigo: 'land', nombre: 'Terrestre', descripcion: 'Desplazamiento por vías terrestres.', activo: true },
  { id: 'medio-river', codigo: 'river', nombre: 'Fluvial', descripcion: 'Desplazamiento por ríos y otros cuerpos de agua navegables.', activo: true },
  { id: 'medio-air', codigo: 'air', nombre: 'Aéreo', descripcion: 'Desplazamiento mediante transporte aéreo.', activo: true },
];

const TIPO: Record<string, TipoNodo> = {
  municipio: 'municipality',
  atractivo: 'tourist_attraction',
  comunidad: 'community',
  punto_referencia: 'reference_point',
};
const CATEGORIA: Record<string, Categoria> = {
  natural: 'natural',
  cultural: 'cultural',
  historica: 'historical',
  recreativa: 'recreational',
};
const MEDIO: Partial<Record<TravelMedium, string>> = { terrestre: 'medio-land', fluvial: 'medio-river', 'aéreo': 'medio-air' };

const MUN_QUIBDO = 'mun-27001';

function nodo(partial: Partial<Nodo> & Pick<Nodo, 'id' | 'nombre' | 'tipo'>): Nodo {
  return {
    municipioId: null,
    referenciaUbicacion: null,
    latitud: null,
    longitud: null,
    altitud: null,
    precisionGps: null,
    archivadoEn: null,
    creadoEn: SEED_AT,
    actualizadoEn: SEED_AT,
    ...partial,
  };
}

/** Guide nodes. The guide chapter is "San Francisco de Quibdó", so they belong to Quibdó. */
const nodosGuia: Nodo[] = guia.map((d) => {
  const tipo = TIPO[d.tipoNodo] ?? 'tourist_attraction';
  return nodo({
    id: d.id,
    nombre: d.name,
    tipo,
    municipioId: tipo === 'municipality' ? null : MUN_QUIBDO,
    latitud: d.lngLat ? d.lngLat[1] : null,
    longitud: d.lngLat ? d.lngLat[0] : null,
  });
});

/** Demo municipalities (no coordinates registered). */
const OTROS_MUNICIPIOS: Array<{ nodoId: string; nombre: string; divipola: string }> = [
  { nodoId: 'bahia-solano', nombre: 'Bahía Solano', divipola: '27075' },
  { nodoId: 'nuqui', nombre: 'Nuquí', divipola: '27495' },
  { nodoId: 'el-carmen-de-atrato', nombre: 'El Carmen de Atrato', divipola: '27245' },
  { nodoId: 'istmina', nombre: 'Istmina', divipola: '27361' },
];

export const nodosSeed: Nodo[] = [
  ...nodosGuia,
  ...OTROS_MUNICIPIOS.map((m) => nodo({ id: m.nodoId, nombre: m.nombre, tipo: 'municipality' })),
];

export const municipiosSeed: Municipio[] = [
  { id: MUN_QUIBDO, nodoId: QUIBDO_CENTER_ID, departamentoId: 'dep-27', codigoDivipola: '27001', creadoEn: SEED_AT, actualizadoEn: SEED_AT },
  ...OTROS_MUNICIPIOS.map((m) => ({
    id: `mun-${m.divipola}`,
    nodoId: m.nodoId,
    departamentoId: 'dep-27',
    codigoDivipola: m.divipola,
    creadoEn: SEED_AT,
    actualizadoEn: SEED_AT,
  })),
];

export const destinosSeed: Destino[] = guia.map((d) => ({
  id: `dest-${d.id}`,
  nodoId: d.id,
  categoria: CATEGORIA[d.category] ?? 'cultural',
  descripcion: d.reseña,
  observaciones: 'Datos de una guía de 2011, por verificar.',
  estadoVerificacion: 'pending',
  archivadoEn: null,
  creadoEn: SEED_AT,
  actualizadoEn: SEED_AT,
}));

/** Local project images usable as demo photos (public/, see public/images/CREDITS.md). */
export const BIBLIOTECA_IMAGENES: Array<{ ruta: string; descripcion: string; tamanoBytes: number }> = [
  { ruta: '/images/hero-atrato.webp', descripcion: 'Río Atrato, Medio Atrato', tamanoBytes: 106280 },
  { ruta: '/images/rio-atrato-panoramico.webp', descripcion: 'Río Atrato (vista aérea)', tamanoBytes: 212354 },
  { ruta: '/images/quibdo-ciudad.webp', descripcion: 'Quibdó, Chocó', tamanoBytes: 152640 },
  { ruta: '/images/architecture-quibdo.webp', descripcion: 'Arquitectura de Quibdó', tamanoBytes: 180074 },
  { ruta: '/images/catedral.webp', descripcion: 'Catedral de Quibdó', tamanoBytes: 115582 },
  { ruta: '/images/landscape-nuqui-1.webp', descripcion: 'Paisaje de Nuquí', tamanoBytes: 291438 },
  { ruta: '/images/landscape-nuqui-2.webp', descripcion: 'Paisaje de Nuquí (reserva)', tamanoBytes: 57764 },
  { ruta: '/images/cascada.webp', descripcion: 'Cascada en el Chocó', tamanoBytes: 314780 },
  { ruta: '/images/tucan.webp', descripcion: 'Tucán (fauna del Chocó)', tamanoBytes: 70332 },
  { ruta: '/images/fauna-harpia.webp', descripcion: 'Águila harpía (fauna del Chocó)', tamanoBytes: 194566 },
];

export const fotosSeed: FotoNodo[] = [
  {
    id: 'foto-quibdo',
    nodoId: QUIBDO_CENTER_ID,
    ruta: '/destinos/quibdo/cover.webp',
    nombreArchivo: 'cover.webp',
    tipoMime: 'image/webp',
    tamanoBytes: 152640,
    descripcion: 'Foto referencial (Wikimedia Commons, CC BY 2.0)',
    principal: true,
    creadoEn: SEED_AT,
  },
  {
    id: 'foto-catedral',
    nodoId: 'catedral-san-francisco-de-asis',
    ruta: '/destinos/catedral-san-francisco-de-asis/cover.webp',
    nombreArchivo: 'cover.webp',
    tipoMime: 'image/webp',
    tamanoBytes: 115582,
    descripcion: 'Foto referencial (Wikimedia Commons, CC BY 4.0)',
    principal: true,
    creadoEn: SEED_AT,
  },
];

/** Reference connections of the guide: both directions, options only where the medium is known. */
export const conexionesSeed: Conexion[] = referenceConnections.map((c, i) => {
  const opciones = (list: typeof c.opcionesIda, sentido: string): OpcionTransporte[] =>
    list.flatMap((o, j) => {
      const medioId = MEDIO[o.medio];
      if (!medioId) return []; // "no especificado" is not a transport mode of the catalog
      const condiciones = o.condiciones && o.condiciones !== 'Sin dato registrado' ? o.condiciones : null;
      return [{ id: `op-${i}-${sentido}-${j}`, medioId, distanciaKm: o.distanciaKm, tiempoMin: o.tiempoMin, costoCop: o.costoCop, disponibilidad: null, condiciones, descripcion: null }];
    });
  return {
    id: `con-${i + 1}`,
    origenId: c.from,
    destinoId: c.to,
    direccionalidad: c.tipo,
    sentidos:
      c.tipo === 'UNDIRECTED'
        ? [
            { sentido: 'FORWARD', opciones: opciones(c.opcionesIda, 'f') },
            { sentido: 'REVERSE', opciones: opciones(c.opcionesVuelta, 'r') },
          ]
        : [{ sentido: 'FORWARD', opciones: opciones(c.opcionesIda, 'f') }],
    estadoVerificacion: 'pending',
    archivadoEn: null,
    creadoEn: SEED_AT,
    actualizadoEn: SEED_AT,
  };
});
