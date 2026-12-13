import type { FotoInput } from '../data/store';
import type { FotoNodo } from '../data/types';

export type FotoDraft = FotoInput & { id?: string; principal: boolean; key: string };

let seq = 0;
export const draftKey = () => `d${++seq}`;

export const toDrafts = (fotos: FotoNodo[]): FotoDraft[] =>
  fotos.map((f) => ({ key: draftKey(), id: f.id, ruta: f.ruta, nombreArchivo: f.nombreArchivo, tipoMime: f.tipoMime, tamanoBytes: f.tamanoBytes, descripcion: f.descripcion, principal: f.principal }));

/** Strip the editor-only key before saving. */
export const fromDrafts = (fotos: FotoDraft[]) =>
  fotos.map((f) => ({ id: f.id, ruta: f.ruta, nombreArchivo: f.nombreArchivo, tipoMime: f.tipoMime, tamanoBytes: f.tamanoBytes, descripcion: f.descripcion?.trim() || null, principal: f.principal }));
