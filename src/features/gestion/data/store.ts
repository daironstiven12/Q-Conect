/**
 * In-memory demo store for the management module (no backend, no localStorage).
 * Each mutation is async with a short simulated latency and enforces the domain
 * rules of the backend schema (RESTRICT foreign keys, coordinates pair, FORWARD
 * mandatory, REVERSE only for UNDIRECTED, one transport mode per direction, one
 * primary photo per node, one destination per node...). Replace `gestionApi`
 * with real services later; components only use `useGestion` + `gestionApi`.
 */
import { useSyncExternalStore } from 'react';
import {
  conexionesSeed,
  departamentos,
  destinosSeed,
  fotosSeed,
  mediosSeed,
  municipiosSeed,
  nodosSeed,
} from './demoData';
import { ESTADO_LABEL } from './catalogs';
import type {
  Actividad,
  Conexion,
  Departamento,
  Destino,
  EstadoVerificacion,
  FotoNodo,
  MedioTransporte,
  Municipio,
  Nodo,
  Verificacion,
} from './types';

export interface GestionState {
  departamentos: Departamento[];
  municipios: Municipio[];
  nodos: Nodo[];
  destinos: Destino[];
  fotos: FotoNodo[];
  medios: MedioTransporte[];
  conexiones: Conexion[];
  verificaciones: Verificacion[];
  actividad: Actividad[];
}

/** Error with optional per-field messages (Spanish), like the API's AppError. */
export class GestionError extends Error {
  constructor(
    message: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

const now = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const wait = (ms = 380) => new Promise((r) => setTimeout(r, ms));

let state: GestionState = {
  departamentos,
  municipios: municipiosSeed,
  nodos: nodosSeed,
  destinos: destinosSeed,
  fotos: fotosSeed,
  medios: mediosSeed,
  conexiones: conexionesSeed,
  verificaciones: [],
  actividad: [
    { id: 'act-seed', accion: 'cargar', entidad: 'datos', descripcion: 'Datos demostrativos cargados para esta sesión', fecha: now() },
  ],
};

const listeners = new Set<() => void>();
function set(next: Partial<GestionState>, log?: Omit<Actividad, 'id' | 'fecha'>) {
  state = { ...state, ...next };
  if (log) state = { ...state, actividad: [{ ...log, id: uid('act'), fecha: now() }, ...state.actividad].slice(0, 50) };
  listeners.forEach((l) => l());
}

export function useGestion(): GestionState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/* ------------------------------------------------------------------ */
/* selectors                                                           */
/* ------------------------------------------------------------------ */
export const nodoById = (s: GestionState, id: string | null | undefined) => (id ? s.nodos.find((n) => n.id === id) : undefined);
export const municipioById = (s: GestionState, id: string | null | undefined) => (id ? s.municipios.find((m) => m.id === id) : undefined);
export const municipioDeNodo = (s: GestionState, nodoId: string) => s.municipios.find((m) => m.nodoId === nodoId);
export const nombreMunicipio = (s: GestionState, m: Municipio | undefined) => (m ? (nodoById(s, m.nodoId)?.nombre ?? '—') : '—');
/** Municipality a node belongs to (itself, for municipality nodes). */
export function municipioNombreDeNodo(s: GestionState, n: Nodo | undefined): string {
  if (!n) return '—';
  if (n.tipo === 'municipality') return n.nombre;
  return nombreMunicipio(s, municipioById(s, n.municipioId));
}
export const medioById = (s: GestionState, id: string) => s.medios.find((m) => m.id === id);
export const fotosDeNodo = (s: GestionState, nodoId: string) => s.fotos.filter((f) => f.nodoId === nodoId);
export const fotoPrincipal = (s: GestionState, nodoId: string) => s.fotos.find((f) => f.nodoId === nodoId && f.principal);
export const conexionesDeNodo = (s: GestionState, nodoId: string) => s.conexiones.filter((c) => c.origenId === nodoId || c.destinoId === nodoId);
export const nodosDeMunicipio = (s: GestionState, m: Municipio) => s.nodos.filter((n) => n.municipioId === m.id);
export const usoDeMedio = (s: GestionState, medioId: string) =>
  s.conexiones.filter((c) => c.sentidos.some((d) => d.opciones.some((o) => o.medioId === medioId))).length;

/** Location state derived from the node columns (no separate flag exists in the model). */
export type EstadoUbicacion = 'gps' | 'aproximada' | 'sin';
export function estadoUbicacion(n: Nodo): EstadoUbicacion {
  if (n.latitud === null || n.longitud === null) return 'sin';
  return n.precisionGps !== null ? 'gps' : 'aproximada';
}

/* ------------------------------------------------------------------ */
/* validation helpers                                                  */
/* ------------------------------------------------------------------ */
type Errors = Record<string, string>;
const REQUIRED = 'Este campo es obligatorio.';

function checkCoords(e: Errors, lat: number | null, lng: number | null) {
  if ((lat === null) !== (lng === null)) {
    if (lat === null) e.latitud = 'Indica también la latitud.';
    else e.longitud = 'Indica también la longitud.';
  }
  if (lat !== null && (lat < -90 || lat > 90)) e.latitud = 'La latitud debe estar entre -90 y 90.';
  if (lng !== null && (lng < -180 || lng > 180)) e.longitud = 'La longitud debe estar entre -180 y 180.';
}
function fail(e: Errors, message = 'Revisa los campos marcados.') {
  if (Object.keys(e).length) throw new GestionError(message, e);
}

/* ------------------------------------------------------------------ */
/* API (simulated)                                                     */
/* ------------------------------------------------------------------ */
export interface MunicipioInput {
  nombre: string;
  departamentoId: string;
  codigoDivipola: string;
  referenciaUbicacion: string | null;
  latitud: number | null;
  longitud: number | null;
}
export type NodoInput = Omit<Nodo, 'id' | 'archivadoEn' | 'creadoEn' | 'actualizadoEn'>;
export type DestinoInput = Pick<Destino, 'nodoId' | 'categoria' | 'descripcion' | 'observaciones'>;
export type MedioInput = Omit<MedioTransporte, 'id'>;
export type ConexionInput = Pick<Conexion, 'origenId' | 'destinoId' | 'direccionalidad' | 'sentidos'>;
export interface FotoInput {
  ruta: string;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  descripcion: string | null;
}

function validarMunicipio(d: MunicipioInput, editingId?: string) {
  const e: Errors = {};
  if (!d.nombre.trim()) e.nombre = REQUIRED;
  else if (d.nombre.length > 150) e.nombre = 'Máximo 150 caracteres.';
  if (!d.departamentoId) e.departamentoId = 'Selecciona el departamento.';
  if (!d.codigoDivipola.trim()) e.codigoDivipola = REQUIRED;
  else if (!/^\d{5}$/.test(d.codigoDivipola.trim())) e.codigoDivipola = 'El código DIVIPOLA municipal tiene 5 dígitos.';
  else if (state.municipios.some((m) => m.codigoDivipola === d.codigoDivipola.trim() && m.id !== editingId))
    e.codigoDivipola = 'Ya existe un municipio con este código.';
  if (d.referenciaUbicacion && d.referenciaUbicacion.length > 500) e.referenciaUbicacion = 'Máximo 500 caracteres.';
  checkCoords(e, d.latitud, d.longitud);
  fail(e);
}

function validarNodo(d: NodoInput) {
  const e: Errors = {};
  if (!d.nombre.trim()) e.nombre = REQUIRED;
  else if (d.nombre.length > 150) e.nombre = 'Máximo 150 caracteres.';
  if (!d.tipo) e.tipo = 'Selecciona el tipo de nodo.';
  if (d.tipo !== 'municipality' && !d.municipioId) e.municipioId = 'Selecciona el municipio al que pertenece.';
  if (d.referenciaUbicacion && d.referenciaUbicacion.length > 500) e.referenciaUbicacion = 'Máximo 500 caracteres.';
  checkCoords(e, d.latitud, d.longitud);
  if (d.precisionGps !== null && d.precisionGps < 0) e.precisionGps = 'No puede ser negativa.';
  fail(e);
}

export function validarConexion(d: ConexionInput) {
  const e: Errors = {};
  if (!d.origenId) e.origenId = 'Selecciona el nodo de origen.';
  if (!d.destinoId) e.destinoId = 'Selecciona el nodo de destino.';
  if (d.origenId && d.origenId === d.destinoId) e.destinoId = 'El destino debe ser distinto del origen.';
  if (!d.sentidos.some((s) => s.sentido === 'FORWARD')) e.sentidos = 'El sentido de ida (FORWARD) es obligatorio.';
  if (d.direccionalidad === 'DIRECTED' && d.sentidos.some((s) => s.sentido === 'REVERSE'))
    e.sentidos = 'Una conexión dirigida no admite sentido de regreso (REVERSE).';
  d.sentidos.forEach((s) => {
    if (s.opciones.length === 0) e[`${s.sentido}.opciones`] = 'Añade al menos una opción de transporte para este sentido.';
    const seen = new Set<string>();
    s.opciones.forEach((o, i) => {
      const k = `${s.sentido}.${i}`;
      if (!o.medioId) e[`${k}.medioId`] = 'Selecciona el medio.';
      else if (seen.has(o.medioId)) e[`${k}.medioId`] = 'Este medio ya está en este sentido.';
      seen.add(o.medioId);
      if (o.distanciaKm !== null && o.distanciaKm < 0) e[`${k}.distanciaKm`] = 'No puede ser negativa.';
      if (o.tiempoMin !== null && (o.tiempoMin < 0 || !Number.isInteger(o.tiempoMin))) e[`${k}.tiempoMin`] = 'Minutos enteros, no negativos.';
      if (o.costoCop !== null && o.costoCop < 0) e[`${k}.costoCop`] = 'No puede ser negativo.';
      if (o.disponibilidad && o.disponibilidad.length > 100) e[`${k}.disponibilidad`] = 'Máximo 100 caracteres.';
    });
  });
  fail(e);
}

function blockers(nodoId: string): string[] {
  const out: string[] = [];
  const nCon = conexionesDeNodo(state, nodoId).length;
  if (nCon) out.push(`${nCon} conexión(es)`);
  if (state.destinos.some((d) => d.nodoId === nodoId)) out.push('un destino turístico');
  const nFot = fotosDeNodo(state, nodoId).length;
  if (nFot) out.push(`${nFot} fotografía(s)`);
  const mun = municipioDeNodo(state, nodoId);
  if (mun) {
    const miembros = nodosDeMunicipio(state, mun).length;
    if (miembros) out.push(`${miembros} nodo(s) del municipio`);
  }
  return out;
}

export const gestionApi = {
  /* municipios */
  async guardarMunicipio(d: MunicipioInput, id?: string): Promise<Municipio> {
    await wait();
    validarMunicipio(d, id);
    const t = now();
    const datosNodo = { nombre: d.nombre.trim(), referenciaUbicacion: d.referenciaUbicacion || null, latitud: d.latitud, longitud: d.longitud };
    if (id) {
      const m = municipioById(state, id)!;
      const mun = { ...m, departamentoId: d.departamentoId, codigoDivipola: d.codigoDivipola.trim(), actualizadoEn: t };
      set(
        {
          municipios: state.municipios.map((x) => (x.id === id ? mun : x)),
          nodos: state.nodos.map((n) => (n.id === m.nodoId ? { ...n, ...datosNodo, actualizadoEn: t } : n)),
        },
        { accion: 'editar', entidad: 'municipio', descripcion: `Municipio «${datosNodo.nombre}» actualizado` },
      );
      return mun;
    }
    const nodoId = uid('nodo');
    const nodo: Nodo = { id: nodoId, tipo: 'municipality', municipioId: null, altitud: null, precisionGps: null, archivadoEn: null, creadoEn: t, actualizadoEn: t, ...datosNodo };
    const mun: Municipio = { id: uid('mun'), nodoId, departamentoId: d.departamentoId, codigoDivipola: d.codigoDivipola.trim(), creadoEn: t, actualizadoEn: t };
    set(
      { nodos: [nodo, ...state.nodos], municipios: [mun, ...state.municipios] },
      { accion: 'crear', entidad: 'municipio', descripcion: `Municipio «${nodo.nombre}» registrado` },
    );
    return mun;
  },
  /** Municipalities have no own status: (de)activating archives their node. */
  async alternarMunicipio(id: string) {
    await wait(250);
    const m = municipioById(state, id)!;
    const n = nodoById(state, m.nodoId)!;
    const archivado = n.archivadoEn ? null : now();
    set(
      { nodos: state.nodos.map((x) => (x.id === n.id ? { ...x, archivadoEn: archivado } : x)) },
      { accion: archivado ? 'archivar' : 'activar', entidad: 'municipio', descripcion: `Municipio «${n.nombre}» ${archivado ? 'desactivado' : 'activado'}` },
    );
  },
  async eliminarMunicipio(id: string) {
    await wait();
    const m = municipioById(state, id)!;
    const b = blockers(m.nodoId);
    if (b.length) throw new GestionError(`No se puede eliminar: tiene ${b.join(', ')} relacionados.`);
    const nombre = nodoById(state, m.nodoId)?.nombre;
    set(
      { municipios: state.municipios.filter((x) => x.id !== id), nodos: state.nodos.filter((n) => n.id !== m.nodoId) },
      { accion: 'eliminar', entidad: 'municipio', descripcion: `Municipio «${nombre}» eliminado` },
    );
  },

  /* nodos */
  async guardarNodo(d: NodoInput, id?: string): Promise<Nodo> {
    await wait();
    validarNodo(d);
    const t = now();
    const clean = { ...d, nombre: d.nombre.trim(), referenciaUbicacion: d.referenciaUbicacion?.trim() || null };
    if (id) {
      const prev = nodoById(state, id)!;
      if (prev.tipo === 'municipality' && d.tipo !== 'municipality')
        throw new GestionError('El tipo de un nodo municipal no se cambia aquí.', { tipo: 'Este nodo representa un municipio.' });
      const n = { ...prev, ...clean, actualizadoEn: t };
      set({ nodos: state.nodos.map((x) => (x.id === id ? n : x)) }, { accion: 'editar', entidad: 'nodo', descripcion: `Nodo «${n.nombre}» actualizado` });
      return n;
    }
    if (d.tipo === 'municipality') throw new GestionError('Los municipios se registran en la sección Municipios.', { tipo: 'Usa la sección Municipios.' });
    const n: Nodo = { ...clean, id: uid('nodo'), archivadoEn: null, creadoEn: t, actualizadoEn: t };
    set({ nodos: [n, ...state.nodos] }, { accion: 'crear', entidad: 'nodo', descripcion: `Nodo «${n.nombre}» registrado` });
    return n;
  },
  async alternarNodo(id: string) {
    await wait(250);
    const n = nodoById(state, id)!;
    const archivado = n.archivadoEn ? null : now();
    set(
      { nodos: state.nodos.map((x) => (x.id === id ? { ...x, archivadoEn: archivado } : x)) },
      { accion: archivado ? 'archivar' : 'activar', entidad: 'nodo', descripcion: `Nodo «${n.nombre}» ${archivado ? 'archivado' : 'activado'}` },
    );
  },
  async eliminarNodo(id: string) {
    await wait();
    const n = nodoById(state, id)!;
    if (n.tipo === 'municipality') throw new GestionError('Este nodo representa un municipio: elimínalo desde Municipios.');
    const b = blockers(id);
    if (b.length) throw new GestionError(`No se puede eliminar: tiene ${b.join(', ')} relacionados.`);
    set({ nodos: state.nodos.filter((x) => x.id !== id) }, { accion: 'eliminar', entidad: 'nodo', descripcion: `Nodo «${n.nombre}» eliminado` });
  },

  /* destinos */
  async guardarDestino(d: DestinoInput, id?: string): Promise<Destino> {
    await wait();
    const e: Errors = {};
    if (!d.nodoId) e.nodoId = 'Selecciona el nodo asociado.';
    else if (state.destinos.some((x) => x.nodoId === d.nodoId && x.id !== id)) e.nodoId = 'Este nodo ya tiene un destino turístico.';
    if (!d.categoria) e.categoria = 'Selecciona la categoría.';
    fail(e);
    const t = now();
    const nombre = nodoById(state, d.nodoId)?.nombre;
    const clean = { ...d, descripcion: d.descripcion?.trim() || null, observaciones: d.observaciones?.trim() || null };
    if (id) {
      const x = { ...state.destinos.find((y) => y.id === id)!, ...clean, actualizadoEn: t };
      set({ destinos: state.destinos.map((y) => (y.id === id ? x : y)) }, { accion: 'editar', entidad: 'destino', descripcion: `Destino «${nombre}» actualizado` });
      return x;
    }
    const x: Destino = { ...clean, id: uid('dest'), estadoVerificacion: 'pending', archivadoEn: null, creadoEn: t, actualizadoEn: t };
    set({ destinos: [x, ...state.destinos] }, { accion: 'crear', entidad: 'destino', descripcion: `Destino «${nombre}» registrado` });
    return x;
  },
  async alternarDestino(id: string) {
    await wait(250);
    const d = state.destinos.find((x) => x.id === id)!;
    const archivado = d.archivadoEn ? null : now();
    set(
      { destinos: state.destinos.map((x) => (x.id === id ? { ...x, archivadoEn: archivado } : x)) },
      { accion: archivado ? 'archivar' : 'activar', entidad: 'destino', descripcion: `Destino «${nodoById(state, d.nodoId)?.nombre}» ${archivado ? 'archivado' : 'activado'}` },
    );
  },
  async eliminarDestino(id: string) {
    await wait();
    const d = state.destinos.find((x) => x.id === id)!;
    if (state.verificaciones.some((v) => v.entidad === 'destino' && v.registroId === id))
      throw new GestionError('No se puede eliminar: tiene verificaciones registradas. Puedes archivarlo.');
    set({ destinos: state.destinos.filter((x) => x.id !== id) }, { accion: 'eliminar', entidad: 'destino', descripcion: `Destino «${nodoById(state, d.nodoId)?.nombre}» eliminado` });
  },

  /* fotos (node_photos) */
  /** Replace the photos of a node (gallery editor). Order = display order. One primary at most. */
  async guardarFotos(nodoId: string, fotos: Array<FotoInput & { id?: string; principal: boolean }>) {
    await wait();
    if (fotos.filter((f) => f.principal).length > 1) throw new GestionError('Solo puede haber una foto principal por nodo.');
    const t = now();
    const nuevas: FotoNodo[] = fotos.map((f) => ({ ...f, id: f.id ?? uid('foto'), nodoId, creadoEn: state.fotos.find((x) => x.id === f.id)?.creadoEn ?? t }));
    set(
      { fotos: [...state.fotos.filter((f) => f.nodoId !== nodoId), ...nuevas] },
      { accion: 'editar', entidad: 'foto', descripcion: `Galería de «${nodoById(state, nodoId)?.nombre}» actualizada (${nuevas.length} foto/s)` },
    );
  },
  async eliminarFoto(id: string) {
    await wait(250);
    const f = state.fotos.find((x) => x.id === id)!;
    set({ fotos: state.fotos.filter((x) => x.id !== id) }, { accion: 'eliminar', entidad: 'foto', descripcion: `Foto de «${nodoById(state, f.nodoId)?.nombre}» eliminada` });
  },
  async marcarPrincipal(id: string) {
    await wait(250);
    const f = state.fotos.find((x) => x.id === id)!;
    set(
      { fotos: state.fotos.map((x) => (x.nodoId === f.nodoId ? { ...x, principal: x.id === id } : x)) },
      { accion: 'editar', entidad: 'foto', descripcion: `Nueva foto principal para «${nodoById(state, f.nodoId)?.nombre}»` },
    );
  },

  /* medios de transporte */
  async guardarMedio(d: MedioInput, id?: string): Promise<MedioTransporte> {
    await wait();
    const e: Errors = {};
    const nombre = d.nombre.trim();
    const codigo = d.codigo.trim();
    if (!nombre) e.nombre = REQUIRED;
    else if (nombre.length > 80) e.nombre = 'Máximo 80 caracteres.';
    else if (state.medios.some((m) => m.nombre.toLowerCase() === nombre.toLowerCase() && m.id !== id)) e.nombre = 'Ya existe un medio con este nombre.';
    if (!codigo) e.codigo = REQUIRED;
    else if (!/^[a-z][a-z0-9_]*$/.test(codigo) || codigo.length > 50) e.codigo = 'Minúsculas, números y guion bajo; empieza por letra (máx. 50).';
    else if (state.medios.some((m) => m.codigo === codigo && m.id !== id)) e.codigo = 'Ya existe un medio con este código.';
    if (d.descripcion && d.descripcion.length > 255) e.descripcion = 'Máximo 255 caracteres.';
    fail(e);
    const m: MedioTransporte = { id: id ?? uid('medio'), nombre, codigo, descripcion: d.descripcion?.trim() || null, activo: d.activo };
    set(
      { medios: id ? state.medios.map((x) => (x.id === id ? m : x)) : [...state.medios, m] },
      { accion: id ? 'editar' : 'crear', entidad: 'medio', descripcion: `Medio «${m.nombre}» ${id ? 'actualizado' : 'registrado'}` },
    );
    return m;
  },
  async eliminarMedio(id: string) {
    await wait();
    const m = medioById(state, id)!;
    const uso = usoDeMedio(state, id);
    if (uso) throw new GestionError(`No se puede eliminar: lo usan ${uso} conexión(es). Puedes desactivarlo.`);
    set({ medios: state.medios.filter((x) => x.id !== id) }, { accion: 'eliminar', entidad: 'medio', descripcion: `Medio «${m.nombre}» eliminado` });
  },

  /* conexiones */
  async guardarConexion(d: ConexionInput, id?: string): Promise<Conexion> {
    await wait(500);
    const sentidos = d.direccionalidad === 'DIRECTED' ? d.sentidos.filter((s) => s.sentido === 'FORWARD') : d.sentidos;
    validarConexion({ ...d, sentidos });
    const t = now();
    const label = `${nodoById(state, d.origenId)?.nombre} → ${nodoById(state, d.destinoId)?.nombre}`;
    const conSentidos = sentidos.map((s) => ({ ...s, opciones: s.opciones.map((o) => ({ ...o, id: o.id || uid('op') })) }));
    if (id) {
      const c = { ...state.conexiones.find((x) => x.id === id)!, ...d, sentidos: conSentidos, actualizadoEn: t };
      set({ conexiones: state.conexiones.map((x) => (x.id === id ? c : x)) }, { accion: 'editar', entidad: 'conexion', descripcion: `Conexión ${label} actualizada` });
      return c;
    }
    const c: Conexion = { ...d, sentidos: conSentidos, id: uid('con'), estadoVerificacion: 'pending', archivadoEn: null, creadoEn: t, actualizadoEn: t };
    set({ conexiones: [c, ...state.conexiones] }, { accion: 'crear', entidad: 'conexion', descripcion: `Conexión ${label} registrada` });
    return c;
  },
  async alternarConexion(id: string) {
    await wait(250);
    const c = state.conexiones.find((x) => x.id === id)!;
    const archivado = c.archivadoEn ? null : now();
    set(
      { conexiones: state.conexiones.map((x) => (x.id === id ? { ...x, archivadoEn: archivado } : x)) },
      { accion: archivado ? 'archivar' : 'activar', entidad: 'conexion', descripcion: `Conexión ${nodoById(state, c.origenId)?.nombre} → ${nodoById(state, c.destinoId)?.nombre} ${archivado ? 'archivada' : 'activada'}` },
    );
  },
  async eliminarConexion(id: string) {
    await wait();
    const c = state.conexiones.find((x) => x.id === id)!;
    if (state.verificaciones.some((v) => v.entidad === 'conexion' && v.registroId === id))
      throw new GestionError('No se puede eliminar: tiene verificaciones registradas. Puedes archivarla.');
    set(
      { conexiones: state.conexiones.filter((x) => x.id !== id) },
      { accion: 'eliminar', entidad: 'conexion', descripcion: `Conexión ${nodoById(state, c.origenId)?.nombre} → ${nodoById(state, c.destinoId)?.nombre} eliminada` },
    );
  },

  /* verificaciones (connection_verifications / destination_verifications) */
  async registrarVerificacion(entidad: Verificacion['entidad'], registroId: string, estado: EstadoVerificacion, notas: string | null, verificadoPor: string | null) {
    await wait();
    if (!estado) throw new GestionError('Revisa los campos marcados.', { estado: 'Selecciona el estado.' });
    if (notas && notas.length > 2000) throw new GestionError('Revisa los campos marcados.', { notas: 'Máximo 2000 caracteres.' });
    const v: Verificacion = { id: uid('ver'), entidad, registroId, estado, notas: notas?.trim() || null, verificadoPor, verificadoEn: now() };
    // the record's current status follows its latest verification (same transaction in the backend)
    if (entidad === 'conexion') {
      const c = state.conexiones.find((x) => x.id === registroId)!;
      set(
        { verificaciones: [v, ...state.verificaciones], conexiones: state.conexiones.map((x) => (x.id === registroId ? { ...x, estadoVerificacion: estado, actualizadoEn: v.verificadoEn } : x)) },
        { accion: 'verificar', entidad: 'verificacion', descripcion: `Conexión ${nodoById(state, c.origenId)?.nombre} → ${nodoById(state, c.destinoId)?.nombre}: ${ESTADO_LABEL[estado]}` },
      );
    } else {
      const d = state.destinos.find((x) => x.id === registroId)!;
      set(
        { verificaciones: [v, ...state.verificaciones], destinos: state.destinos.map((x) => (x.id === registroId ? { ...x, estadoVerificacion: estado, actualizadoEn: v.verificadoEn } : x)) },
        { accion: 'verificar', entidad: 'verificacion', descripcion: `Destino «${nodoById(state, d.nodoId)?.nombre}»: ${ESTADO_LABEL[estado]}` },
      );
    }
    return v;
  },
};

/** Display label of a connection: "Origen → Destino" or "Origen ↔ Destino". */
export function etiquetaConexion(s: GestionState, c: Conexion) {
  return `${nodoById(s, c.origenId)?.nombre ?? '—'} ${c.direccionalidad === 'DIRECTED' ? '→' : '↔'} ${nodoById(s, c.destinoId)?.nombre ?? '—'}`;
}
export const verificacionesDe = (s: GestionState, entidad: Verificacion['entidad'], id: string) =>
  s.verificaciones.filter((v) => v.entidad === entidad && v.registroId === id);
