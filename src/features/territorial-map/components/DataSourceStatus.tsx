import { Database } from 'lucide-react';
import type { ConnectionsState } from '../hooks/useTerritorialMapData';
import type { PlaceSummary } from '../model/adapters';

interface DataSourceStatusProps {
  municipalityName: string;
  summary: PlaceSummary;
  connections: ConnectionsState;
  loadedAt: Date;
}

/** Indica que el mapa usa datos reales del backend y resume qué se puede dibujar. */
export function DataSourceStatus({
  municipalityName,
  summary,
  connections,
  loadedAt,
}: DataSourceStatusProps) {
  const time = loadedAt.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="qc-tmap-source" role="status">
      <p className="qc-tmap-source__title">
        <Database size={15} aria-hidden="true" /> Datos reales del backend · {time}
      </p>
      <p>
        {municipalityName}: {summary.total} lugar(es), {summary.withCoordinates} en el mapa,{' '}
        {summary.withoutCoordinates + summary.invalidCoordinates} sin ubicación válida,{' '}
        {summary.touristDestinations} destino(s) turístico(s).
      </p>
      <p>{connectionsSummary(connections)}</p>
    </div>
  );
}

function connectionsSummary(connections: ConnectionsState): string {
  switch (connections.status) {
    case 'waiting':
    case 'loading':
      return 'Consultando las conexiones registradas…';
    case 'error':
      return `No se pudieron consultar las conexiones: ${connections.message}`;
    case 'ready':
      return `${connections.items.length} conexión(es) registrada(s). Aún no se dibujan: el backend no tiene su trazado.`;
  }
}
