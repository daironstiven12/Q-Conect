import { useMemo, useState, type ReactNode } from 'react';
import { Cargando } from './primitives';
import { EstadoVacio, EstadoError } from './primitives';

export interface Columna<T> { key: string; titulo: string; render?: (row: T) => ReactNode; sortable?: boolean; }

/** Tabla: orden por columna, paginación, carga, vacío; versión móvil; ARIA. */
export function Tabla<T extends Record<string, unknown>>({ columnas, filas, cargando, error, onReintentar, pageSize = 10, vacio = 'No hay registros.' }: { columnas: Columna<T>[]; filas: T[]; cargando?: boolean; error?: string; onReintentar?: () => void; pageSize?: number; vacio?: string }) {
  const [sortKey, setSortKey] = useState<string | null>(null); const [sortAsc, setSortAsc] = useState(true); const [page, setPage] = useState(1);
  const sorted = useMemo(() => { if (!sortKey) return filas; return [...filas].sort((a,b)=>{ const va=a[sortKey]; const vb=b[sortKey]; const r=String(va??'').localeCompare(String(vb??'')); return sortAsc?r:-r; }); }, [filas,sortKey,sortAsc]);
  const pageFilas = sorted.slice((page-1)*pageSize, page*pageSize); const pages=Math.max(1,Math.ceil(sorted.length/pageSize));
  if (cargando) return <Cargando />;
  if (error) return <EstadoError mensaje={error} onReintentar={onReintentar} />;
  if (!filas.length) return <EstadoVacio mensaje={vacio} />;
  return (
    <div className="qc-table-wrap">
      <table className="qc-table">
        <thead><tr>{columnas.map((c)=>(<th key={c.key} scope="col" aria-sort={sortKey===c.key ? (sortAsc?'ascending':'descending') : undefined}>{c.sortable ? <button type="button" onClick={()=>{ if(sortKey===c.key) setSortAsc(!sortAsc); else {setSortKey(c.key);setSortAsc(true);} }}>{c.titulo}</button> : c.titulo}</th>))}</tr></thead>
        <tbody>{pageFilas.map((row,i)=>(<tr key={String(row.id ?? i)}>{columnas.map((c)=>(<td key={c.key} data-label={c.titulo}>{c.render ? c.render(row) : String(row[c.key] ?? '')}</td>))}</tr>))}</tbody>
      </table>
      <nav className="qc-pagination" aria-label="Paginación"><button type="button" disabled={page<=1} onClick={()=>setPage(page-1)}>Anterior</button><span>{page}/{pages}</span><button type="button" disabled={page>=pages} onClick={()=>setPage(page+1)}>Siguiente</button></nav>
    </div>
  );
}
