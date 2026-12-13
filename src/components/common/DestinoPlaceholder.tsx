import { BookOpen, Camera, Landmark, Trees, type LucideIcon } from 'lucide-react';
import { IMAGEN_ILUSTRATIVA } from '../../mocks/destinos';

const ICONS: Record<string, LucideIcon> = { natural: Trees, cultural: BookOpen, historica: Landmark, recreativa: Camera, Ciudad: Landmark };
const FALLBACK: LucideIcon = Camera;

/** Branded placeholder (no fake photo): gradient + category icon + name + "Imagen ilustrativa". */
export function DestinoPlaceholder({ category, name, label = IMAGEN_ILUSTRATIVA }: { category?: string; name?: string; label?: string }) {
  const Icon = (category && ICONS[category]) || FALLBACK;
  return (
    <span className="destino-placeholder" role="img" aria-label={`${name ?? 'Destino'} — ${label}`}>
      <Icon size={30} strokeWidth={1.5} aria-hidden="true" className="destino-placeholder__icon" />
      {name && <span className="destino-placeholder__name">{name}</span>}
      <span className="destino-placeholder__label">{label}</span>
    </span>
  );
}