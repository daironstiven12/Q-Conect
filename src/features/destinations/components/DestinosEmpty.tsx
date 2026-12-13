import { SearchX } from 'lucide-react';

/** No-results state with a way back to the full list. */
export function DestinosEmpty({ query, onReset }: { query: string; onReset: () => void }) {
  return (
    <div className="dz-empty" role="status">
      <span className="dz-empty__icon" aria-hidden="true">
        <SearchX size={30} />
      </span>
      <h2 className="dz-empty__title">No encontramos destinos</h2>
      <p className="dz-empty__text">
        {query ? (
          <>
            Ningún destino coincide con «<strong>{query}</strong>» y los filtros elegidos.
          </>
        ) : (
          'Ningún destino coincide con los filtros elegidos.'
        )}{' '}
        Prueba con otra palabra, otro municipio u otra categoría.
      </p>
      <button type="button" className="dz-empty__btn" onClick={onReset}>
        Ver todos los destinos
      </button>
    </div>
  );
}
