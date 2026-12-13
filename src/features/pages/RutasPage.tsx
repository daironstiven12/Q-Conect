import { useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Plane, Route as RouteIcon, Ship, type LucideIcon } from 'lucide-react';
import { PageLayout } from './PageLayout';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { MapFeature } from '../map/MapFeature';
import { CONNECTIONS_NOTE, QUIBDO_CENTER_ID, SIN_DATO_REGISTRADO, cardImage, destinos, nodeById, type TravelMedium } from '../../mocks/destinos';
import { findRoutes, nodeName, routeTotal, type RouteCandidate, type WeightKey, type WeightedEdge } from '../../utils/graph';
import { useAuth } from '../auth/AuthProvider';
import { REQUIRE_LOGIN_FOR_ROUTES } from '../../config/routes';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

const NAME = (id: string) => nodeName(id);
const PHOTO = (id: string): string | null => { if (id===QUIBDO_CENTER_ID) return '/destinos/quibdo/cover.webp'; const d=nodeById(id); return d ? cardImage(d).src : null; };
const ALL = [{ id: QUIBDO_CENTER_ID, name: 'Quibdó' }, ...destinos.filter((d)=>d.id!==QUIBDO_CENTER_ID).map((d)=>({id:d.id,name:d.name}))];
const VALID_IDS = new Set(ALL.map((d)=>d.id));
const MEDIOS: readonly TravelMedium[] = ['terrestre','fluvial','aéreo','no especificado'];

type Criterion = 'distancia' | 'tiempo' | 'costo';
const CRITERIA: { value: Criterion; label: string }[] = [
  { value:'distancia', label:'Distancia' },
  { value:'tiempo', label:'Tiempo' },
  { value:'costo', label:'Costo' },
];
function weightKey(criterion: Criterion): WeightKey { return criterion==='distancia' ? 'distanciaKm' : criterion==='tiempo' ? 'tiempoMin' : 'costoCop'; }
function normalizeCriterion(value: string | null): Criterion { return value==='tiempo'||value==='costo'||value==='distancia' ? value : 'distancia'; }
function normalizeId(value: string | null, fallback: string): string { return value && VALID_IDS.has(value) ? value : fallback; }
function normalizeMedio(value: string | null): TravelMedium | undefined { return MEDIOS.includes(value as TravelMedium) ? value as TravelMedium : undefined; }

export function RutasPage() {
  const [searchParams, setSearchParams] = useSearchParams(); const location = useLocation();
  const { user, cargando } = useAuth();
  const reduced = usePrefersReducedMotion(); void reduced;

  const origin = normalizeId(searchParams.get('origen'), QUIBDO_CENTER_ID);
  const destination = normalizeId(searchParams.get('destino'), destinos.find((d)=>d.id!==QUIBDO_CENTER_ID)?.id ?? QUIBDO_CENTER_ID);
  const criterion = normalizeCriterion(searchParams.get('criterio'));
  const medio = normalizeMedio(searchParams.get('medio'));
  const key = weightKey(criterion);

  const [calculated, setCalculated] = useState(() => Boolean(searchParams.get('origen') || searchParams.get('destino') || searchParams.get('criterio') || searchParams.get('medio')));
  const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [selected, setSelected] = useState(0);

  const routes = useMemo(() => {
    if (!calculated || loading || origin===destination) return origin===destination && calculated ? [{id:0,nodos:[origin],aristas:[]}] : [];
    try { return findRoutes(origin,destination,key,medio,3); } catch { return []; }
  }, [calculated,loading,origin,destination,key,medio]);

  const noPath = calculated && !loading && !error && routes.length===0;
  const currentRoute = routes.find((r)=>r.id===selected) ?? routes[0] ?? null;
  const sessionBlocked = REQUIRE_LOGIN_FOR_ROUTES && !cargando && !user;
  const sessionLoading = REQUIRE_LOGIN_FOR_ROUTES && cargando;

  function updateParam(name: string, value: string) {
    setSearchParams((prev) => { const next=new URLSearchParams(prev); if(value) next.set(name,value); else next.delete(name); return next; }, { replace:true });
    setCalculated(true); // keep result synchronized; calculate still explicit + shareable
  }
  function patchParams(values: Record<string,string>) { setSearchParams((prev)=>{ const next=new URLSearchParams(prev); for(const [k,v] of Object.entries(values)){ if(v) next.set(k,v); else next.delete(k); } return next; },{replace:true}); }

  async function calcular() {
    if (sessionBlocked) return;
    setError(''); setSelected(0); setCalculated(true); setLoading(true);
    try { await new Promise((r)=>window.setTimeout(r,120)); findRoutes(origin,destination,key,medio,3); } catch { setError('No se pudo calcular la ruta.'); } finally { setLoading(false); }
  }

  const shareable = useMemo(() => `/rutas?origen=${encodeURIComponent(origin)}&destino=${encodeURIComponent(destination)}&criterio=${criterion}${medio ? `&medio=${encodeURIComponent(medio)}` : ''}`,[origin,destination,criterion,medio]); void shareable;

  return (
    <PageLayout title="Rutas" eyebrow="Conexiones de referencia">
      <DocumentTitle title="Rutas" />
      <div className="container">
        {sessionBlocked ? (
          <section className="qc-auth qc-session-card" aria-labelledby="rutas-login-title">
            <h2 id="rutas-login-title">Inicia sesión para calcular rutas</h2>
            <p>Necesitas una sesión para ver y comparar conexiones de referencia.</p>
            <Link className="btn qc-btn-primary" to="/iniciar-sesion" state={{ from: `/rutas${location.search}` }}>Iniciar sesión</Link>
          </section>
        ) : sessionLoading ? <p className="qc-page-message" role="status">Cargando…</p> : (
          <>
            <div className="qc-toolbar qc-route-form">
              <label className="qc-field"><span>Origen</span><select value={origin} onChange={(e)=>updateParam('origen',e.target.value)}>{ALL.map((p)=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <label className="qc-field"><span>Destino</span><select value={destination} onChange={(e)=>updateParam('destino',e.target.value)}>{ALL.map((p)=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <label className="qc-field"><span>Criterio</span><select value={criterion} onChange={(e)=>updateParam('criterio',e.target.value)}>{CRITERIA.map((c)=><option key={c.value} value={c.value}>{c.label}</option>)}</select></label>
              <label className="qc-field"><span>Medio (opcional)</span><select value={medio ?? ''} onChange={(e)=>updateParam('medio',e.target.value)}><option value="">Todos los medios</option>{MEDIOS.filter((m)=>m!=='no especificado').map((m)=><option key={m} value={m}>{m}</option>)}</select></label>
              <button type="button" className="btn qc-btn-secondary" onClick={()=>{ const o=origin; patchParams({origen:destination,destino:o}); }} aria-label="Invertir origen y destino">⇄ Invertir</button>
              <button type="button" className="btn qc-btn-primary" onClick={calcular} disabled={loading}>{loading ? 'Calculando…' : 'Calcular'}</button>
            </div>

            {calculated ? (
              <section className="qc-result qc-route-result" aria-label="Resultado de ruta" aria-live="polite">
                <h2>{NAME(origin)} → {NAME(destination)}</h2>
                {criterion==='costo' && routes.length>0 && routes.some((r)=>routeTotal(r.aristas,key)===null) && <p className="qc-notice" role="status">Hay datos incompletos de costo: no se puede ordenar con certeza. Los totales incompletos quedan como “Sin dato completo”.</p>}
                {loading ? <p className="qc-page-message" role="status">Cargando…</p> : error ? <div className="qc-alert qc-alert--error" role="alert"><p>{error}</p><button type="button" className="btn qc-btn-secondary" onClick={calcular}>Reintentar</button></div> : noPath ? <p className="qc-notice" role="status">No hay camino en las conexiones de referencia entre estos dos lugares.</p> : origin===destination ? <p>Origen y destino son el mismo lugar.</p> : currentRoute ? (
                  <>
                    {routes.length===1 && <p className="dc__sources">Hay 1 ruta.</p>}
                    {routes.length===2 && <p className="dc__sources">Hay 2 rutas; se muestran las que existen.</p>}
                    {routes.length>1 && <div className="qc-filters" role="group" aria-label="Rutas alternativas">{routes.slice(0,3).map((r,i)=><button key={r.id} type="button" className={(currentRoute.id===r.id)?'is-active':''} onClick={()=>setSelected(r.id)}>Ruta {i+1}</button>)}</div>}
                    <RutaResultado ruta={currentRoute} />
                    {routes.length===3 && <p className="dc__sources">Se muestran hasta 3 rutas alternativas.</p>}
                  </>
                ) : <p className="qc-notice">Sin ruta.</p>}
                <p className="qc-notice">{CONNECTIONS_NOTE} Datos de una guía de 2011, por verificar. Las líneas no siguen el trazado real de vías o ríos. Sin datos inventados.</p>
              </section>
            ) : (
              <section className="qc-result" aria-label="Mapa completo">
                <MapFeature showRoutes className="qc-map--route" />
                <p className="qc-notice">{CONNECTIONS_NOTE} Datos de una guía de 2011, por verificar. Al calcular se muestra solo la ruta.</p>
              </section>
            )}
          </>
        )}
      </div>
    </PageLayout>
  );
}

function valueOrMissing(v: number|null|undefined, unit=''): string { return v==null || !Number.isFinite(v) ? SIN_DATO_REGISTRADO : `${v}${unit}`; }
function totalOrMissing(edges: readonly WeightedEdge[], key: WeightKey, unit=''): string { const total=routeTotal(edges,key); return total==null ? 'Sin dato completo' : `${total}${unit}`; }
function totalBlock(label: string, value: string) { return <div className="qc-total"><span>{label}</span><strong>{value}</strong></div>; }

function RutaResultado({ ruta }: { ruta: RouteCandidate }) {
  const n=ruta.nodos.length; const width=Math.max(320,n*150); const mid=70;
  return (
    <article className="qc-route-result qc-route-result--detail" aria-label="Ruta única resultado">
      <h3>Ruta elegida</h3>
      <svg className={`qc-route-svg${usePrefersReducedMotion() ? ' qc-route-svg--reduce' : ''}`} viewBox={`0 0 ${width} 140`} role="img" aria-label={`Recorrido ${ruta.nodos.map(NAME).join(' → ')}`}>
        <defs><marker id="qc-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="currentColor" /></marker></defs>
        {ruta.aristas.map((e,i)=>{ const x1=i*150+48; const x2=(i+1)*150+48; return <line key={`${e.from}-${e.to}-${i}`} className="qc-route-svg__edge" x1={x1} y1={mid} x2={x2-12} y2={mid} markerEnd="url(#qc-arrow)" />; })}
        {ruta.nodos.map((id,i)=>{ const x=i*150+48; return <g key={id+i} className="qc-route-svg__node"><circle cx={x} cy={mid} r="28" /><text x={x} y={mid+46} textAnchor="middle">{NAME(id)}</text></g>; })}
      </svg>

      <ol className="timeline qc-route-steps">
        {ruta.nodos.map((id,i)=>{ return (
          <li key={id+i} className="timeline__item">
            <span className="timeline__dot" aria-hidden="true" />
            <span className="timeline__thumb">{PHOTO(id) ? <img src={PHOTO(id)!} alt="" loading="lazy" width={44} height={44} onError={(e)=>{e.currentTarget.style.display='none';}} /> : <span aria-hidden="true">•</span>}</span>
            <span className="timeline__name">{NAME(id)}</span>
            {i>0 && <span className="timeline__medium">Sin dato registrado</span>}
          </li>
        ); })}
      </ol>

      {/* Aristas separadas para mostrar TODOS los campos por tramo. */}
      <ol className="qc-route-edges" aria-label="Tramos con datos">
        {ruta.aristas.map((e,i)=>{ const Icon=medioIcon(e.medio); return (
          <li key={`${e.from}-${e.to}-${i}`} className="qc-route-edge">
            <strong><Icon size={16} aria-hidden="true" /> {NAME(e.from)} → {NAME(e.to)}</strong>
            <span><span className="qc-route-medio">{e.medio}</span> · {valueOrMissing(e.distanciaKm,' km')} · {valueOrMissing(e.tiempoMin,' min')} · {valueOrMissing(e.costoCop,' COP')}</span>
            <span className="dc__sources dc__sources--small">Disponibilidad: {e.disponibilidad || SIN_DATO_REGISTRADO}</span>
            <span className="dc__sources dc__sources--small">Condiciones: {e.condiciones || SIN_DATO_REGISTRADO}</span>
          </li>
        ); })}
      </ol>

      <div className="qc-totals" aria-label="Totales">
        {totalBlock('Distancia total',totalOrMissing(ruta.aristas,'distanciaKm',' km'))}
        {totalBlock('Tiempo total',totalOrMissing(ruta.aristas,'tiempoMin',' min'))}
        {totalBlock('Costo total',totalOrMissing(ruta.aristas,'costoCop',' COP'))}
      </div>
      <p className="dc__sources dc__sources--small">Sin dato completo: no se suma null como cero; total solo si todos los tramos tienen dato.</p>
    </article>
  );
}

function medioIcon(medio: TravelMedium): LucideIcon { if(medio==='fluvial') return Ship; if(medio==='aéreo') return Plane; return RouteIcon; }