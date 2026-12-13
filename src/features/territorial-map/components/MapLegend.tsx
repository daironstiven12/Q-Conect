import type { CatalogLabel } from '../model/types';
import { CategoryIcon } from './categoryVisuals';

/** Leyenda con las categorías presentes en los datos. */
export function MapLegend({ categories }: { categories: readonly CatalogLabel[] }) {
  if (categories.length === 0) return null;
  return (
    <div className="qc-tlegend" aria-label="Leyenda de categorías">
      {categories.map((category) => (
        <span key={category.code} className="qc-tlegend__item">
          <span className="qc-tlegend__icon" aria-hidden="true">
            <CategoryIcon code={category.code} size={13} strokeWidth={2.2} />
          </span>
          {category.name}
        </span>
      ))}
      <span className="qc-tlegend__item">
        <span className="qc-tlegend__cluster" aria-hidden="true">
          3
        </span>
        Destinos agrupados
      </span>
    </div>
  );
}
