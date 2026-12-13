import { destinos as QC } from '../mocks/destinos';
import type { Destino, Filtros } from '../types';

export interface DestinosService {
  listar(filtros?: Filtros): Promise<Destino[]>;
  obtener(id: string): Promise<Destino | null>;
  crear(datos: Partial<Destino>): Promise<Destino>;
  actualizar(id: string, datos: Partial<Destino>): Promise<Destino>;
  desactivar(id: string): Promise<Destino>;
}

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const FECHA = '2026-12-09T00:00:00.000Z';

/** Adapt current Q-Conecta entries into Fase-2 `Destino`. Fields not present are empty; nothing invented. */
function toDestino(d: (typeof QC)[number]): Destino {
  return {
    id: d.id, nombre: d.name, descripcion: d.reseña, categoriaId: d.category, municipioId: '', referenciaUbicacion: d.locationNote,
    latitud: d.lngLat ? d.lngLat[1] : null, longitud: d.lngLat ? d.lngLat[0] : null, observaciones: d.locationNote, activo: true,
    fechaCreacion: FECHA, fechaActualizacion: FECHA, imagenes: [], 
  };
}

export class MockDestinosService implements DestinosService {
  private store: Destino[] = QC.filter((d) => d.id !== 'quibdo').map(toDestino); // public destinos
  constructor() { /* seed quibdo? center; keep 17 incl quibdo */ this.store = QC.map(toDestino); }

  async listar(filtros?: Filtros): Promise<Destino[]> { await delay(); let out = [...this.store]; if (filtros?.q) { const q=String(filtros.q).toLowerCase(); out = out.filter((d)=>d.nombre.toLowerCase().includes(q)); } return out; }
  async obtener(id: string): Promise<Destino | null> { await delay(120); return this.store.find((d) => d.id === id) ?? null; }
  async crear(datos: Partial<Destino>): Promise<Destino> { await delay(); const d = { ...emptyDestino, ...datos, id: datos.id ?? `n${this.store.length + 1}`, fechaCreacion: FECHA, fechaActualizacion: FECHA }; this.store.push(d); return d; }
  async actualizar(id: string, datos: Partial<Destino>): Promise<Destino> { await delay(); const i = this.store.findIndex((d)=>d.id===id); if (i<0) throw new Error('no encontrado'); const upd = { ...this.store[i]!, ...datos, fechaActualizacion: FECHA }; this.store[i] = upd; return upd; }
  async desactivar(id: string): Promise<Destino> { await delay(); return this.actualizar(id, { activo: false }); }
}

const emptyDestino: Destino = { id: '', nombre: '', descripcion: '', categoriaId: '', municipioId: '', referenciaUbicacion: '', latitud: null, longitud: null, activo: true, fechaCreacion: FECHA, fechaActualizacion: FECHA, imagenes: [] };
