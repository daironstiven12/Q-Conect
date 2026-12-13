import { Building2, Images, LayoutDashboard, MapPin, Mountain, Sailboat, ShieldCheck, Waypoints, type LucideIcon } from 'lucide-react';

export const BASE = '/admin/gestion-conectividad';

export interface Seccion {
  path: string;
  label: string;
  title: string;
  icon: LucideIcon;
  description: string;
}

export const SECCIONES: Seccion[] = [
  { path: '', label: 'Panel principal', title: 'Panel principal', icon: LayoutDashboard, description: 'Estado general de la información turística y de conectividad.' },
  { path: 'municipios', label: 'Municipios', title: 'Municipios', icon: Building2, description: 'Registros administrativos de los municipios y su nodo en el grafo.' },
  { path: 'nodos', label: 'Nodos y lugares', title: 'Nodos y lugares', icon: MapPin, description: 'Puntos del grafo: atractivos, comunidades y puntos de referencia.' },
  { path: 'destinos', label: 'Destinos turísticos', title: 'Destinos turísticos', icon: Mountain, description: 'Perfil turístico de los nodos: categoría, descripción y fotografías.' },
  { path: 'conexiones', label: 'Conexiones y rutas', title: 'Conexiones y rutas', icon: Waypoints, description: 'Relaciones entre nodos, sus sentidos y opciones de transporte.' },
  { path: 'medios', label: 'Medios de transporte', title: 'Medios de transporte', icon: Sailboat, description: 'Catálogo de medios que usan las opciones de transporte.' },
  { path: 'galeria', label: 'Galería fotográfica', title: 'Galería fotográfica', icon: Images, description: 'Fotografías asociadas a nodos y destinos.' },
  { path: 'verificaciones', label: 'Verificaciones', title: 'Verificaciones', icon: ShieldCheck, description: 'Estado y trazabilidad de la verificación de conexiones y destinos.' },
];

export const rutaSeccion = (path: string) => (path ? `${BASE}/${path}` : BASE);

export function seccionActual(pathname: string): Seccion | undefined {
  const rest = pathname.replace(BASE, '').replace(/^\/|\/$/g, '');
  return SECCIONES.find((s) => s.path === rest);
}
