import type { CatalogSummaryDto } from '../../../territorial-map/api/schemas';
import { ESTADOS } from '../../data/catalogs';
import type { EstadoVerificacion } from '../../data/types';
import { Badge, EstadoBadge } from '../../ui/Badge';

const isEstado = (code: string): code is EstadoVerificacion => (ESTADOS as readonly string[]).includes(code);

/** Estado de verificación del backend; un código sin estilo propio usa la insignia neutra. */
export function EstadoApiBadge({ status }: { status: CatalogSummaryDto }) {
  return isEstado(status.code) ? <EstadoBadge estado={status.code} /> : <Badge tone="neutral">{status.name}</Badge>;
}
