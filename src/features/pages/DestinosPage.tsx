import { useCallback, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { DestinoPanel } from '../destinations/DestinoPanel';
import { DestinosHero } from '../destinations/components/DestinosHero';
import { DestinosSearchBar, type FilterOption } from '../destinations/components/DestinosSearchBar';
import { DestinosToolbar } from '../destinations/components/DestinosToolbar';
import { DestinoCard } from '../destinations/components/DestinoCard';
import { DestinosEmpty } from '../destinations/components/DestinosEmpty';
import { DestinosError } from '../destinations/components/DestinosError';
import { PAGE_SIZE, toCard } from '../destinations/destinosCatalog';
import { AVISO_ENLACE_ANTERIOR, destinationsService, pageCount, positiveInt, useApiQuery } from '../destinations/api';
import type { TouristDestinationDto } from '../territorial-map/api/schemas';

type FilterKey = 'q' | 'categoria' | 'municipio' | 'verificacion' | 'pagina';

/**
 * Destinos con datos reales (GET /tourist-destinations). Los filtros y la página viven en la
 * URL (`q`, `categoria`, `municipio`, `verificacion`, `pagina`), así que la búsqueda de Inicio
 * (`?q=`) y las recargas conservan el resultado. Filtrar y paginar lo hace el backend.
 */
export function DestinosPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const categoria = params.get('categoria') ?? '';
  const verificacion = params.get('verificacion') ?? '';
  const municipalityId = positiveInt(params.get('municipio'));
  const page = positiveInt(params.get('pagina')) ?? 1;
  const [draft, setDraft] = useState(query);
  const [selected, setSelected] = useState<TouristDestinationDto | null>(null);

  const catalogs = useApiQuery('catalogos', (signal) =>
    Promise.all([
      destinationsService.categories(signal),
      destinationsService.verificationStatuses(signal),
      destinationsService.municipalities(signal),
    ]),
  );
  const [categories, statuses, municipalities] = catalogs.data ?? [[], [], []];

  // La URL usa códigos legibles; el backend filtra por id. Sin catálogo aún, se espera.
  const needsCatalog = Boolean(categoria || verificacion);
  const categoryId = categories.find((c) => c.code === categoria)?.id;
  const statusId = statuses.find((s) => s.code === verificacion)?.id;
  const ready = !needsCatalog || catalogs.data !== undefined;
  const unknownCode = ready && ((categoria && !categoryId) || (verificacion && !statusId));

  const listKey = ready && !unknownCode ? JSON.stringify([query, categoryId, municipalityId, statusId, page]) : null;
  const list = useApiQuery(listKey, (signal) =>
    destinationsService.list(
      { name: query, categoryId, municipalityId, verificationStatusId: statusId, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
      signal,
    ),
  );

  const shown = list.data ?? (list.loading ? list.previous : undefined);
  const cards = useMemo(() => (shown?.items ?? []).map((d) => toCard(d, destinationsService.photoUrl)), [shown]);
  const total = unknownCode ? 0 : (list.data?.total ?? null);
  const pages = pageCount(list.data?.total ?? 0, PAGE_SIZE);

  const categoryOptions: FilterOption[] = categories.map((c) => ({ value: c.code, label: c.name }));
  const statusOptions: FilterOption[] = statuses.map((s) => ({ value: s.code, label: s.name }));
  const municipioOptions: FilterOption[] = municipalities.map((m) => ({ value: String(m.id), label: m.name }));

  /** Escribe un filtro en la URL; cambiar un filtro vuelve a la primera página. */
  function setFilter(key: FilterKey, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!value) next.delete(key);
        else next.set(key, value);
        if (key !== 'pagina') next.delete('pagina');
        return next;
      },
      { replace: key !== 'pagina' },
    );
  }

  function changeDraft(v: string) {
    setDraft(v);
    if (!v.trim()) setFilter('q', ''); // vaciar el campo vuelve a mostrar todo
  }

  function resetAll() {
    setDraft('');
    setParams({}, { replace: true });
  }

  const goTo = (p: number) => {
    setFilter('pagina', p > 1 ? String(p) : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const closePanel = useCallback(() => setSelected(null), [setSelected]);

  // Llegada desde un enlace anterior sin coincidencia única (ver DestinoDetallePage). El aviso
  // vive en el estado de la navegación: desaparece al cambiar la búsqueda.
  const state: unknown = useLocation().state;
  const legacyNotice = typeof state === 'object' && state !== null && 'aviso' in state && state.aviso === AVISO_ENLACE_ANTERIOR;

  return (
    <div className="dz-page">
      <DocumentTitle title="Destinos" />
      <DestinosHero />

      <div className="container dz-main">
        <DestinosSearchBar
          draft={draft}
          onDraftChange={changeDraft}
          onSubmit={() => setFilter('q', draft.trim())}
          municipio={municipalityId ? String(municipalityId) : ''}
          municipios={municipioOptions}
          onMunicipioChange={(v) => setFilter('municipio', v)}
          category={categoria}
          categories={categoryOptions}
          onCategoryChange={(v) => setFilter('categoria', v)}
        />

        {legacyNotice && (
          <p className="qc-alert qc-alert--info" role="status">
            {AVISO_ENLACE_ANTERIOR}
          </p>
        )}

        <DestinosToolbar
          category={categoria}
          categories={categoryOptions}
          onCategoryChange={(v) => setFilter('categoria', v)}
          count={total}
          verification={verificacion}
          verifications={statusOptions}
          onVerificationChange={(v) => setFilter('verificacion', v)}
        />

        {list.error ? (
          <DestinosError message={list.error.message} onRetry={list.reload} />
        ) : catalogs.error && needsCatalog ? (
          <DestinosError message={catalogs.error.message} onRetry={catalogs.reload} />
        ) : cards.length > 0 ? (
          <>
            <ul className="dz-grid" aria-label="Destinos" aria-busy={list.loading}>
              {cards.map((card, i) => (
                <li key={card.id}>
                  <DestinoCard card={card} index={i} onOpen={(c) => setSelected(c.destination)} />
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <nav className="dz-pager" aria-label="Páginas de destinos">
                <button type="button" className="btn qc-btn-secondary" disabled={page <= 1 || list.loading} onClick={() => goTo(page - 1)}>
                  <ChevronLeft size={16} aria-hidden="true" /> Anterior
                </button>
                <span aria-current="page">
                  Página {Math.min(page, pages)} de {pages}
                </span>
                <button type="button" className="btn qc-btn-secondary" disabled={page >= pages || list.loading} onClick={() => goTo(page + 1)}>
                  Siguiente <ChevronRight size={16} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        ) : list.loading || !ready ? (
          <p className="qc-page-message" role="status">
            Cargando destinos…
          </p>
        ) : page > 1 && (list.data?.total ?? 0) > 0 ? (
          <DestinosEmpty query="" onReset={() => goTo(1)} />
        ) : (
          <DestinosEmpty query={query} onReset={resetAll} />
        )}

        <p className="dz-note">
          <Info size={15} aria-hidden="true" /> Información del registro de Q-Conecta. Cada destino indica su estado de verificación; los datos no registrados se señalan como tales.
        </p>
      </div>

      <DestinoPanel destino={selected} municipios={catalogs.data ? municipalities : undefined} onClose={closePanel} />
    </div>
  );
}
