import { CloudOff, RotateCcw } from 'lucide-react';

/** Error de carga con opción de reintento, con el mismo formato que el estado vacío. */
export function DestinosError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="dz-empty" role="alert">
      <span className="dz-empty__icon" aria-hidden="true">
        <CloudOff size={30} />
      </span>
      <h2 className="dz-empty__title">No pudimos cargar los destinos</h2>
      <p className="dz-empty__text">{message}</p>
      <button type="button" className="dz-empty__btn" onClick={onRetry}>
        <RotateCcw size={16} aria-hidden="true" /> Reintentar
      </button>
    </div>
  );
}
