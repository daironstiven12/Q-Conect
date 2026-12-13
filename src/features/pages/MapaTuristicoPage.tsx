import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  ChevronLeft,
  Compass,
  LayoutGrid,
  LocateFixed,
  Map as MapIcon,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import {
  useTerritorialMapData,
  type ConnectionsState,
  type TerritorialMapData,
} from '../territorial-map/hooks/useTerritorialMapData';
import { summarizePlaces } from '../territorial-map/model/adapters';
import {
  EMPTY_FILTERS,
  filterPlaces,
  hasActiveFilters,
  sortPlaces,
  type KindFilter,
  type PlaceFilters,
  type PlaceOrder,
  type ScopeFilter,
} from '../territorial-map/model/filters';
import { legsFromReference } from '../territorial-map/model/geography';
import type { MapPlace } from '../territorial-map/model/types';
import { DEFAULT_REFERENCE_DIVIPOLA } from '../territorial-map/config';
import { TerritorialMap } from '../territorial-map/components/TerritorialMap';
import type { MapFraming } from '../territorial-map/components/TerritorialMapCanvas';
import { PlaceListItem } from '../territorial-map/components/PlaceListItem';
import { SelectedPlacePanel } from '../territorial-map/components/SelectedPlacePanel';
import { DataSourceStatus } from '../territorial-map/components/DataSourceStatus';
import { DestinationCard } from '../territorial-map/components/DestinationCard';
import { MapLegend } from '../territorial-map/components/MapLegend';
import { CategoryIcon } from '../territorial-map/components/categoryVisuals';
import '../territorial-map/territorial-map.css';

const SELECTED_PARAM = 'nodo';
const ORDER_LABELS: Record<PlaceOrder, string> = {
  default: 'Por defecto',
  'name-asc': 'Nombre (A–Z)',
  'name-desc': 'Nombre (Z–A)',
};
const KIND_LABELS: Record<KindFilter, string> = {
  destination: 'Destinos turísticos',
  municipality: 'Municipios',
  other: 'Otros lugares (puntos de referencia, comunidades sin perfil)',
};
const NO_IDS: ReadonlySet<number> = new Set();

function readSelectedParam(value: string | null): number | null {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Mapa Turístico conectado al backend. Quibdó y sus alrededores son la vista por defecto; la
 * búsqueda y el filtro de municipio alcanzan los destinos de cualquier municipio registrado.
 * La lista, el mapa y la tarjeta comparten la selección por identificador de nodo (?nodo=).
 */
export function MapaTuristicoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<PlaceFilters>(EMPTY_FILTERS);
  const [order, setOrder] = useState<PlaceOrder>('default');
  const [panelOpen, setPanelOpen] = useState(true);
  // Se guardan con el nodo al que pertenecen: al cambiar la selección se cierran solos.
  const [routeFor, setRouteFor] = useState<number | null>(null);
  const [detailsFor, setDetailsFor] = useState<number | null>(null);
  const selectedNodeId = readSelectedParam(searchParams.get(SELECTED_PARAM));
  const { state, retry, connections, retryConnections } = useTerritorialMapData(
    DEFAULT_REFERENCE_DIVIPOLA,
  );
  const data = state.status === 'ready' ? state.data : null;

  const visible = useMemo(
    () => (data ? sortPlaces(filterPlaces(data.places, filters, data.zone), order) : []),
    [data, filters, order],
  );
  const selected = data?.places.find((place) => place.nodeId === selectedNodeId) ?? null;
  const routeOpen = selected !== null && routeFor === selected.nodeId;

  // Tramos registrados desde Quibdó; null si el lugar ya está en Quibdó. Mientras las
  // conexiones no llegan la lista queda vacía y la tarjeta indica que se están consultando.
  const legs = useMemo(() => {
    if (!data || !selected || selected.municipalityId === data.reference.id) return null;
    if (connections.status !== 'ready') return [];
    return legsFromReference(connections.items, data.places, data.reference.id, selected.nodeId);
  }, [data, selected, connections]);

  const routeNodeIds = useMemo<ReadonlySet<number>>(() => {
    if (!routeOpen || !legs || !selected) return NO_IDS;
    return new Set([selected.nodeId, ...legs.map((leg) => leg.fromNodeId)]);
  }, [routeOpen, legs, selected]);

  // Se dibujan sueltos, fuera de los grupos: el seleccionado y los extremos del recorrido.
  const pinned = useMemo<MapPlace[]>(() => {
    if (!data || !selected) return [];
    const ids = new Set([selected.nodeId, ...routeNodeIds]);
    return data.places.filter((place) => ids.has(place.nodeId) && place.coordinates);
  }, [data, selected, routeNodeIds]);

  const framing = useMemo<MapFraming>(() => {
    if (!data) return { key: 'loading', places: [] };
    if (routeOpen && selected) return { key: `route-${selected.nodeId}`, places: pinned };
    const exploring = filters.scope === 'all' || filters.municipalityId !== null;
    if (exploring) {
      return { key: `all-${filters.scope}-${filters.municipalityId ?? ''}`, places: visible };
    }
    return {
      key: 'zone',
      places: data.places.filter((place) => data.zone.has(place.nodeId) && place.destination),
    };
    // El mapa solo reencuadra cuando cambia la clave, no con cada filtro.
  }, [data, routeOpen, selected, pinned, filters.scope, filters.municipalityId, visible]);

  function select(nodeId: number | null) {
    setSearchParams(nodeId ? { [SELECTED_PARAM]: String(nodeId) } : {}, { replace: true });
  }
  function updateFilters(patch: Partial<PlaceFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }
  function openDetails() {
    if (!selected) return;
    setDetailsFor(selected.nodeId);
    setPanelOpen(true);
  }

  // Selección desde el mapa: el elemento correspondiente se hace visible en la lista.
  useEffect(() => {
    if (selectedNodeId)
      document.getElementById(`map-card-${selectedNodeId}`)?.scrollIntoView({ block: 'nearest' });
  }, [selectedNodeId]);
  useEffect(() => {
    if (detailsFor !== null)
      document.getElementById('qc-tmap-details')?.scrollIntoView({ block: 'start' });
  }, [detailsFor]);

  return (
    <div
      className={`qc-map-page-full qc-map-page-full--search qc-tmap-page${panelOpen ? '' : ' is-panel-collapsed'}`}
    >
      <DocumentTitle title="Mapa Turístico" />
      <aside
        id="qc-map-panel"
        className="qc-map-side"
        aria-label="Panel de búsqueda y resultados"
        inert={!panelOpen}
      >
        <div className="qc-mside">
          <header className="qc-mside__head">
            <span className="qc-mside__head-icon" aria-hidden="true">
              <MapIcon size={26} strokeWidth={1.8} />
            </span>
            <div>
              <h1 className="qc-mside__title">Mapa Turístico</h1>
              <p className="qc-mside__subtitle">
                {data ? `${data.reference.name} y alrededores` : 'Quibdó y alrededores'}
              </p>
            </div>
          </header>

          <div className="qc-mside__body">
            {state.status === 'loading' && (
              <div className="qc-tmap-note" role="status">
                <p>
                  {state.stage === 'catalogs'
                    ? 'Consultando municipios y categorías…'
                    : 'Cargando destinos turísticos…'}
                </p>
                {state.slow && (
                  <p>El servidor está tardando más de lo habitual. La consulta sigue en curso.</p>
                )}
              </div>
            )}
            {state.status === 'error' && (
              <div className="qc-tmap-error" role="alert">
                <p>
                  <strong>No se pudo conectar con el backend.</strong>
                </p>
                <p>{state.message}</p>
                <button type="button" className="qc-mside__clear" onClick={retry}>
                  <RefreshCw size={14} aria-hidden="true" /> Reintentar
                </button>
              </div>
            )}
            {data && (
              <ReadyPanel
                data={data}
                filters={filters}
                order={order}
                visible={visible}
                selectedNodeId={selectedNodeId}
                connections={connections}
                onFilters={updateFilters}
                onClearFilters={() => setFilters(EMPTY_FILTERS)}
                onOrder={setOrder}
                onSelect={select}
              />
            )}
            {selected && detailsFor === selected.nodeId && (
              <div id="qc-tmap-details">
                <SelectedPlacePanel place={selected} onClear={() => setDetailsFor(null)} />
              </div>
            )}
          </div>
        </div>
      </aside>
      <div className="qc-map-page__map">
        {/* MapLibre sigue el nuevo tamaño del panel con su propio ResizeObserver. */}
        <button
          type="button"
          className="qc-map-panel-toggle"
          onClick={() => setPanelOpen((open) => !open)}
          aria-controls="qc-map-panel"
          aria-expanded={panelOpen}
          aria-label={panelOpen ? 'Ocultar panel del mapa' : 'Mostrar panel del mapa'}
          title={panelOpen ? 'Ocultar panel' : 'Mostrar panel'}
        >
          <ChevronLeft size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <TerritorialMap
          className="qc-map--full"
          places={visible}
          pinned={pinned}
          selectedNodeId={selectedNodeId}
          routeNodeIds={routeNodeIds}
          framing={framing}
          onSelect={select}
        />
        {data && selected && (
          <DestinationCard
            key={selected.nodeId}
            place={selected}
            referenceName={data.reference.name}
            legs={legs}
            connectivity={connections.status}
            connectivityError={connections.status === 'error' ? connections.message : null}
            onRetryConnectivity={retryConnections}
            routeOpen={routeOpen}
            onToggleRoute={() => setRouteFor(routeOpen ? null : selected.nodeId)}
            onDetails={openDetails}
            onClose={() => select(null)}
          />
        )}
        {data && <MapLegend categories={presentCategories(data)} />}
        {data && !selected && visible.every((place) => place.locationStatus !== 'valid') && (
          <p className="qc-tmap-overlay" role="status">
            {visible.length === 0
              ? 'No hay destinos que coincidan con los filtros.'
              : 'Ninguno de los destinos mostrados tiene coordenadas registradas: aparecen solo en la lista.'}
          </p>
        )}
      </div>
    </div>
  );
}

/** Categorías con al menos un destino, en el orden del catálogo. */
function presentCategories(data: TerritorialMapData) {
  return data.categories.filter((category) =>
    data.places.some((place) => place.destination?.category.code === category.code),
  );
}

interface ReadyPanelProps {
  data: TerritorialMapData;
  filters: PlaceFilters;
  order: PlaceOrder;
  visible: readonly MapPlace[];
  selectedNodeId: number | null;
  connections: ConnectionsState;
  onFilters: (patch: Partial<PlaceFilters>) => void;
  onClearFilters: () => void;
  onOrder: (order: PlaceOrder) => void;
  onSelect: (nodeId: number | null) => void;
}

function ReadyPanel({
  data,
  filters,
  order,
  visible,
  selectedNodeId,
  connections,
  onFilters,
  onClearFilters,
  onOrder,
  onSelect,
}: ReadyPanelProps) {
  const categories = presentCategories(data);
  const verifications = [
    ...new Map(
      data.places.flatMap((place) =>
        place.destination
          ? [[place.destination.verification.code, place.destination.verification.name] as const]
          : [],
      ),
    ).entries(),
  ];
  // Solo municipios con algún destino turístico; los demás siguen en el backend.
  const municipalities = data.municipalities.filter((municipality) =>
    data.places.some((place) => place.destination && place.municipalityId === municipality.id),
  );
  const zonePlaces = data.places.filter((place) => data.zone.has(place.nodeId));
  const searchingEverywhere = Boolean(filters.query.trim()) && filters.scope === 'zone';
  const noun = filters.kind === 'destination' ? 'destino' : 'lugar';
  const plural = filters.kind === 'destination' ? 'destinos' : 'lugares';

  return (
    <>
      <div className="qc-search qc-mside__search">
        <Search size={17} className="qc-mside__search-icon" aria-hidden="true" />
        <input
          type="search"
          className="qc-search__input"
          placeholder="Buscar destinos o categorías…"
          value={filters.query}
          onChange={(event) => onFilters({ query: event.target.value })}
          aria-label="Buscar destinos o categorías"
        />
        {filters.query && (
          <button
            type="button"
            className="qc-search__clear"
            onClick={() => onFilters({ query: '' })}
            aria-label="Limpiar búsqueda"
          >
            ×
          </button>
        )}
      </div>

      <div className="qc-tscope" role="group" aria-label="Zona del mapa">
        {(
          [
            ['zone', `${data.reference.name} y alrededores`],
            ['all', 'Todo el Chocó'],
          ] as [ScopeFilter, string][]
        ).map(([scope, label]) => (
          <button
            key={scope}
            type="button"
            className={filters.scope === scope ? 'is-active' : ''}
            aria-pressed={filters.scope === scope}
            onClick={() => onFilters({ scope, municipalityId: null })}
          >
            {scope === 'zone' ? (
              <LocateFixed size={14} aria-hidden="true" />
            ) : (
              <Compass size={14} aria-hidden="true" />
            )}
            {label}
          </button>
        ))}
      </div>

      {categories.length > 0 && (
        <div
          className="qc-filters qc-mside__chips qc-tchips"
          role="group"
          aria-label="Filtrar por categoría turística"
        >
          <button
            type="button"
            className={!filters.categoryCode ? 'is-active' : ''}
            aria-pressed={!filters.categoryCode}
            onClick={() => onFilters({ categoryCode: null })}
          >
            <LayoutGrid size={15} aria-hidden="true" /> Todas
          </button>
          {categories.map((category) => {
            return (
              <button
                key={category.code}
                type="button"
                className={filters.categoryCode === category.code ? 'is-active' : ''}
                aria-pressed={filters.categoryCode === category.code}
                onClick={() => onFilters({ categoryCode: category.code })}
              >
                <CategoryIcon code={category.code} size={15} /> {category.name}
              </button>
            );
          })}
        </div>
      )}

      <details className="qc-tmore">
        <summary>
          <SlidersHorizontal size={16} aria-hidden="true" /> Más filtros
          {hasActiveFilters(filters) && <span className="qc-tmore__dot" aria-label="activos" />}
        </summary>
        <div className="qc-tmore__body">
          <label className="qc-field">
            <span>Municipio</span>
            <select
              value={filters.municipalityId ?? ''}
              onChange={(event) =>
                onFilters({
                  municipalityId: event.target.value ? Number(event.target.value) : null,
                })
              }
            >
              <option value="">Según la zona elegida</option>
              {municipalities.map((municipality) => (
                <option key={municipality.id} value={municipality.id}>
                  {municipality.name}
                </option>
              ))}
            </select>
          </label>
          <label className="qc-field">
            <span>Tipo de lugar</span>
            <select
              value={filters.kind ?? ''}
              onChange={(event) =>
                onFilters({ kind: (event.target.value || null) as KindFilter | null })
              }
            >
              {(Object.keys(KIND_LABELS) as KindFilter[]).map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABELS[kind]}
                </option>
              ))}
              <option value="">Todos los lugares</option>
            </select>
          </label>
          {verifications.length > 0 && (
            <label className="qc-field">
              <span>Estado de verificación</span>
              <select
                value={filters.verificationCode ?? ''}
                onChange={(event) => onFilters({ verificationCode: event.target.value || null })}
              >
                <option value="">Todos</option>
                {verifications.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="qc-field">
            <span>Ordenar por</span>
            <select value={order} onChange={(event) => onOrder(event.target.value as PlaceOrder)}>
              {(Object.keys(ORDER_LABELS) as PlaceOrder[]).map((key) => (
                <option key={key} value={key}>
                  {ORDER_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
          <label className="qc-switch">
            <input
              type="checkbox"
              role="switch"
              checked={filters.onlyWithLocation}
              onChange={(event) => onFilters({ onlyWithLocation: event.target.checked })}
            />
            <span className="qc-switch__track" aria-hidden="true" />
            <span>Solo con ubicación en el mapa</span>
          </label>
          <button
            type="button"
            className="qc-mside__clear"
            onClick={onClearFilters}
            disabled={!hasActiveFilters(filters)}
          >
            <RotateCcw size={14} aria-hidden="true" /> Restablecer filtros
          </button>
        </div>
      </details>

      <section className="qc-mside__results" aria-labelledby="qc-mside-resultados">
        <h2 id="qc-mside-resultados" className="qc-tcount" aria-live="polite">
          {visible.length} {visible.length === 1 ? `${noun} encontrado` : `${plural} encontrados`}
        </h2>
        {searchingEverywhere && (
          <p className="qc-tmap-note">La búsqueda incluye destinos de todos los municipios.</p>
        )}
        {visible.length === 0 ? (
          <p className="qc-empty">
            {zonePlaces.some((place) => place.destination) || filters.scope === 'all'
              ? 'Sin resultados para estos filtros.'
              : `Todavía no hay destinos turísticos registrados en ${data.reference.name} y sus alrededores.`}
          </p>
        ) : (
          <ul className="qc-map-list qc-tlist">
            {visible.map((place) => (
              <PlaceListItem
                key={place.nodeId}
                place={place}
                selected={place.nodeId === selectedNodeId}
                onPick={onSelect}
              />
            ))}
          </ul>
        )}
      </section>

      <DataSourceStatus
        municipalityName={`${data.reference.name} y alrededores`}
        summary={summarizePlaces(zonePlaces.filter((place) => place.destination))}
        connections={connections}
        loadedAt={data.loadedAt}
      />
    </>
  );
}
