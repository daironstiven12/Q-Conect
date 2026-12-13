import { useId, useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronsUpDown } from 'lucide-react';

/** Rows-per-page choices offered by every table of the module. */
export const PAGE_SIZES = [5, 10, 20, 50] as const;

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Present = sortable by this value. */
  sort?: (row: T) => string | number;
  className?: string;
  /** Hidden label in the mobile card layout. */
  hideLabelOnMobile?: boolean;
}

/**
 * Accessible table with sortable headers and pagination; becomes a card list
 * on small screens (CSS). Pagination returns to page 1 whenever `resetKey`
 * (search/filters), the sort or the page size change, and is clamped to the
 * last existing page when rows disappear (e.g. after deleting).
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  caption,
  empty,
  resetKey = '',
  pageSize = 10,
  initialSort,
  rowClassName,
  paginate = true,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  caption: string;
  empty: ReactNode;
  resetKey?: string;
  pageSize?: number;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  rowClassName?: (row: T) => string;
  /** false: las filas ya son una página del servidor; la paginación la dibuja quien llama. */
  paginate?: boolean;
}) {
  const [sort, setSort] = useState(initialSort ?? null);
  const [size, setSize] = useState(pageSize);
  const [pager, setPager] = useState({ key: resetKey, page: 1 });
  const page = pager.key === resetKey ? pager.page : 1;

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sort) return rows;
    const get = col.sort;
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')) * factor;
    });
  }, [rows, columns, sort]);

  const pages = paginate ? Math.max(1, Math.ceil(sorted.length / size)) : 1;
  const current = Math.min(page, pages);
  const slice = paginate ? sorted.slice((current - 1) * size, current * size) : sorted;
  const go = (p: number) => setPager({ key: resetKey, page: Math.min(Math.max(1, p), pages) });
  function changeSize(n: number) {
    setSize(n);
    setPager({ key: resetKey, page: 1 });
  }

  function toggle(key: string) {
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
    go(1);
  }

  if (!rows.length) return <div className="gx-empty-wrap">{empty}</div>;

  return (
    <div className="gx-table-card">
      <div className="gx-table-scroll">
        <table className="gx-table">
          <caption className="visually-hidden">
            {caption}. {sorted.length} registros, página {current} de {pages}.
          </caption>
          <thead>
            <tr>
              {columns.map((c) => {
                const dir = sort?.key === c.key ? sort.dir : null;
                return (
                  <th key={c.key} scope="col" className={c.className} aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sort ? (
                      <button type="button" className="gx-th-sort" onClick={() => toggle(c.key)}>
                        {c.header}
                        {dir === 'asc' ? <ArrowUp size={14} aria-hidden="true" /> : dir === 'desc' ? <ArrowDown size={14} aria-hidden="true" /> : <ChevronsUpDown size={14} aria-hidden="true" className="gx-th-sort__idle" />}
                      </button>
                    ) : c.header ? (
                      c.header
                    ) : null}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => (
              <tr key={rowKey(row)} className={rowClassName?.(row)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.className} data-label={c.hideLabelOnMobile ? undefined : c.header || undefined}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {paginate && <Pagination page={current} pages={pages} total={sorted.length} pageSize={size} onPage={go} onPageSize={changeSize} />}
    </div>
  );
}

/** Page numbers with ellipses: first, last and a window around the current page (a gap never hides a single page). */
function pageItems(page: number, pages: number, around: number): Array<number | 'gap'> {
  const keep = new Set<number>([1, pages]);
  for (let i = page - around; i <= page + around; i++) if (i >= 1 && i <= pages) keep.add(i);
  const sorted = [...keep].sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  sorted.forEach((n, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && n - prev === 2) out.push(prev + 1);
    else if (prev !== undefined && n - prev > 2) out.push('gap');
    out.push(n);
  });
  return out;
}

/**
 * Shared pager: record range, optional rows-per-page selector and
 * first / previous / numbered / next / last navigation.
 */
export function Pagination({
  page,
  pages,
  total,
  pageSize,
  onPage,
  onPageSize,
  sizes = PAGE_SIZES,
  unidad = 'registros',
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
  /** Present = show the rows-per-page selector. */
  onPageSize?: (n: number) => void;
  sizes?: readonly number[];
  unidad?: string;
}) {
  const sizeId = useId();
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  const items = pageItems(page, pages, 1);
  const first = page <= 1;
  const last = page >= pages;
  return (
    <nav className="gx-pager" aria-label="Paginación">
      <p className="gx-pager__info" aria-live="polite">
        Mostrando <strong>{from}–{to}</strong> de <strong>{total}</strong> {unidad}
      </p>
      <div className="gx-pager__controls">
        {onPageSize && (
          <div className="gx-pager__size">
            <label htmlFor={sizeId}>Filas por página</label>
            <select id={sizeId} className="gx-pager__select" value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
              {sizes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        )}
        {pages > 1 && (
          <ul className="gx-pager__list">
            <li>
              <button type="button" className="gx-pager__btn gx-pager__btn--edge" onClick={() => onPage(1)} disabled={first} aria-label="Primera página" title="Primera página">
                <ChevronsLeft size={16} aria-hidden="true" />
              </button>
            </li>
            <li>
              <button type="button" className="gx-pager__btn" onClick={() => onPage(page - 1)} disabled={first} aria-label="Página anterior" title="Página anterior">
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
            </li>
            {items.map((n, i) =>
              n === 'gap' ? (
                <li key={`gap-${i}`} className="gx-pager__gap" aria-hidden="true">
                  …
                </li>
              ) : (
                <li key={n} className="gx-pager__num">
                  <button type="button" className={`gx-pager__btn ${n === page ? 'is-current' : ''}`} onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Página ${n}`}>
                    {n}
                  </button>
                </li>
              ),
            )}
            <li className="gx-pager__compact">
              <span className="visually-hidden">Página </span>
              {page}
              <span aria-hidden="true"> / </span>
              <span className="visually-hidden"> de </span>
              {pages}
            </li>
            <li>
              <button type="button" className="gx-pager__btn" onClick={() => onPage(page + 1)} disabled={last} aria-label="Página siguiente" title="Página siguiente">
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
            <li>
              <button type="button" className="gx-pager__btn gx-pager__btn--edge" onClick={() => onPage(pages)} disabled={last} aria-label="Última página" title="Última página">
                <ChevronsRight size={16} aria-hidden="true" />
              </button>
            </li>
          </ul>
        )}
      </div>
    </nav>
  );
}
