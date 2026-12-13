import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Network, Plane } from 'lucide-react'; void Plane;
import { PageLayout } from '../pages/PageLayout';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { CONNECTIONS_NOTE } from '../../mocks/destinos';
import { analyzeNetwork, eulerAnalysis, findSimpleCycles, nodeName, type AnalysisEdge, type EulerResult, type NodeDegree, type SimpleCycle } from '../../utils/graph';

const CYCLE_LIMIT = 50; const SCAN_LIMIT = 250; const SAMPLE_NOTE = 'Todo etiquetado como datos de ejemplo';
type SortKey = 'nombre' | 'grado' | 'entrada' | 'salida' | 'id';

export function AnalisisPage() {
  const [loading,setLoading]=useState(true); const [retry,setRetry]=useState(0); const [highlightEdgeIds,setHighlightEdgeIds]=useState<string[]>([]); const [sortKey,setSortKey]=useState<SortKey>('grado'); const [sortAsc,setSortAsc]=useState(false);

  useEffect(()=>{ const t=window.setTimeout(()=>setLoading(false),180); return ()=>window.clearTimeout(t); },[retry]); // simulated local loading

  const result=useMemo(()=>{ if(loading)return {loading:true}; try { const analysis=analyzeNetwork(); const cycles=findSimpleCycles(CYCLE_LIMIT,SCAN_LIMIT); const camino=eulerAnalysis('camino'); const circuito=eulerAnalysis('circuito'); return {analysis,cycles,camino,circuito,error:''}; } catch { return {error:'No se pudo analizar la red de ejemplo.'}; } },[loading]);

  const analysis='analysis' in result ? result.analysis : null; const cycles: SimpleCycle[] = 'cycles' in result ? result.cycles ?? [] : []; const camino: EulerResult | null = 'camino' in result ? result.camino ?? null : null; const circuito: EulerResult | null = 'circuito' in result ? result.circuito ?? null : null; const error='error' in result ? result.error ?? '' : '';

  const sortedDegrees=useMemo(()=>{ const rows=[...(analysis?.degrees ?? [])]; rows.sort((a,b)=>{ const va=a[sortKey] ?? ''; const vb=b[sortKey] ?? ''; const r=typeof va==='number'&&typeof vb==='number' ? va-vb : String(va).localeCompare(String(vb),'es'); return sortAsc?r:-r; }); return rows; },[analysis?.degrees,sortKey,sortAsc]);
  const highlightedEdgeSet=useMemo(()=>new Set(highlightEdgeIds),[highlightEdgeIds]); const highlightedNodeSet=useMemo(()=>nodesForEdges(analysis?.edges ?? [],highlightEdgeIds),[analysis?.edges,highlightEdgeIds]);

  function toggleSort(key:SortKey){ if(sortKey===key)setSortAsc((v)=>!v); else {setSortKey(key);setSortAsc(key==='nombre'||key==='id');} }

  return <PageLayout title="Análisis de la red" eyebrow="Grafo de conectividad · datos de ejemplo">
    <DocumentTitle title="Análisis" />
    <div className="container qc-analysis">
      <section className="qc-alert qc-alert--info" role="note"><strong>Datos de ejemplo.</strong> {CONNECTIONS_NOTE} Datos de una guía de 2011, por verificar; no se añaden conexiones.</section>
      {loading ? <p className="qc-page-message" role="status">Cargando análisis…</p> : error ? <div className="qc-alert qc-alert--error" role="alert"><p>{error}</p><button type="button" className="btn qc-btn-secondary" onClick={()=>{setLoading(true);setRetry((r)=>r+1);}}>Reintentar</button></div> : !analysis || analysis.nodes.length===0 ? <p className="qc-empty" role="status">Sin nodos registrados.</p> : <>
        <section className="qc-stats qc-analysis-summary" aria-label="Resumen">
          <article><h2>Nodos</h2><strong>{analysis.nodes.length}</strong></article>
          <article><h2>Conexiones</h2><strong>{analysis.connections}</strong></article>
          <article><h2>Conexión</h2><strong>{analysis.connected ? 'Conexo' : 'No conexo'}</strong><p>{analysis.components.length} componente(s)</p></article>
          <article><h2>Ciclos simples</h2><strong>{cycles.length}</strong><p>{cycles.length===CYCLE_LIMIT ? `Límite ${CYCLE_LIMIT}` : 'Lista parcial si supera el límite'}</p></article>
        </section>

        <section className="qc-analysis-section" aria-labelledby="grados-title">
          <h2 id="grados-title">Grado de cada nodo</h2>
          <p className="dc__sources">En conexiones no dirigidas, grado = número de incidencias. En dirigidas, entrada/salida; grado = suma. Datos de ejemplo.</p>
          <div className="qc-table-wrap"><table className="qc-table"><thead><tr>{([['nombre','Nodo'],['grado','Grado'],['entrada','Entrada'],['salida','Salida'],['id','Id']] as [SortKey,string][]).map(([key,label])=><th key={key} scope="col" aria-sort={sortKey===key ? (sortAsc?'ascending':'descending') : undefined}><button type="button" onClick={()=>toggleSort(key)}>{label}</button></th>)}</tr></thead><tbody>{sortedDegrees.map((d:NodeDegree)=><tr key={d.id}><td data-label="Nodo"><Link to={`/destinos/${d.id}`}>{d.nombre}</Link></td><td data-label="Grado">{d.grado}</td><td data-label="Entrada">{d.entrada || '—'}</td><td data-label="Salida">{d.salida || '—'}</td><td data-label="Id">{d.id}</td></tr>)}</tbody></table></div>
        </section>

        <section className="qc-analysis-section" aria-labelledby="componentes-title"><h2 id="componentes-title">Componentes</h2>{analysis.components.map((c,i)=><details key={c.join('-')}><summary>Componente {i+1}: {c.length} nodo(s)</summary><p>{c.map(nodeName).join(' · ')}</p></details>)}</section>

        <section className="qc-analysis-section" aria-labelledby="ciclos-title">
          <h2 id="ciclos-title">Ciclos simples encontrados</h2>
          <p className="dc__sources">Límite razonable: {CYCLE_LIMIT} ciclos, con tope interno de búsqueda para no bloquear la página.</p>
          {cycles.length===0 ? <p className="qc-empty">No se encontraron ciclos simples.</p> : <ul className="qc-cycle-list">{cycles.map((cycle)=><li key={cycle.id}><button type="button" className="qc-cycle" onClick={()=>setHighlightEdgeIds(cycle.edges)} aria-label={`Ver ciclo ${cycle.nodes.slice(0,-1).map(nodeName).join(' → ')}`}><CycleSteps nodes={cycle.nodes} /></button></li>)}</ul>}
        </section>

        {camino && <EulerCard result={camino} analysisEdges={analysis.edges} title="Camino de Euler" explanation="Un camino de Euler recorre cada conexión exactamente una vez, sin repetir aristas; puede empezar y terminar en nodos distintos." onShow={setHighlightEdgeIds} />}
        {circuito && <EulerCard result={circuito} analysisEdges={analysis.edges} title="Circuito de Euler" explanation="Un circuito de Euler es un camino de Euler que empieza y termina en el mismo nodo." onShow={setHighlightEdgeIds} />}

        <section className="qc-analysis-section" aria-labelledby="grafo-title"><h2 id="grafo-title">Grafo pequeño <Network size={18} aria-hidden="true" /></h2><SimpleGraph nodes={analysis.nodes} edges={analysis.edges} highlightedEdges={highlightedEdgeSet} highlightedNodes={highlightedNodeSet} />{highlightEdgeIds.length>0 && <button type="button" className="btn qc-btn-secondary" onClick={()=>setHighlightEdgeIds([])}>Quitar resaltado</button>}</section>
      </>}
      <p className="qc-notice">{SAMPLE_NOTE}. No invento conexiones ni datos por verificar.</p>
    </div>
  </PageLayout>;
}

function CycleSteps({ nodes }: { nodes:string[] }) { return <span className="qc-cycle-steps">{nodes.map(nodeName).map((n,i,arr)=><span key={`${n}-${i}`}>{n}{i<arr.length-1 ? ' → ' : ''}</span>)}</span>; }

function EulerCard({ result,title,explanation,analysisEdges,onShow }: { result:EulerResult; title:string; explanation:string; analysisEdges:AnalysisEdge[]; onShow:(edges:string[])=>void }) {
  const byId=new Map(analysisEdges.map((e)=>[e.id,e])); const steps=result.edges.map((id)=>byId.get(id)).filter((e):e is AnalysisEdge=>Boolean(e)); return <section className="qc-analysis-section qc-euler" aria-labelledby={`${result.kind}-title`}>
    <h2 id={`${result.kind}-title`}>{title}</h2><p>{explanation}</p><p className={result.possible?'qc-euler__yes':'qc-euler__no'} role="status"><strong>{result.possible ? 'Existe.' : 'No existe.'}</strong> {result.reason}</p>{result.conditions.length>0 && <ul className="dc__sources dc__sources--small">{result.conditions.slice(0,8).map((c)=><li key={c}>{c}</li>)}</ul>}
    {result.possible && <>
      <button type="button" className="btn qc-btn-primary" onClick={()=>onShow(result.edges)}>Marcar recorrido</button>
      <ol className="qc-euler-steps"><li><strong>Inicio:</strong> {result.nodes[0] ? nodeName(result.nodes[0]) : 'Sin dato registrado'}</li>{steps.map((e,i)=><li key={`${e.id}-${i}`}><strong>Paso {i+1}:</strong> {nodeName(e.from)} {e.tipo==='DIRECTED'?'→':'—'} {nodeName(e.to)}</li>)}<li><strong>Fin:</strong> {steps.length ? nodeName(steps[steps.length-1]!.to) : 'Sin dato registrado'}</li></ol>
    </>}
  </section>;
}

function SimpleGraph({ nodes,edges,highlightedEdges,highlightedNodes }: { nodes:string[]; edges:AnalysisEdge[]; highlightedEdges:Set<string>; highlightedNodes:Set<string> }) {
  const n=nodes.length;const width=Math.max(320,Math.min(1600,n*58));const height=Math.max(280,Math.ceil(n/8)*150); const cols=Math.min(8,Math.max(1,n)); const pos=new Map(nodes.map((id,i)=>[id,{x:45+(i%cols)*((width-90)/Math.max(1,cols-1)),y:45+Math.floor(i/cols)*130}])); const hasDirected=edges.some((e)=>e.tipo==='DIRECTED');
  return <div className="qc-analysis-graph"><svg className="qc-route-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Grafo con ${n} nodos y ${edges.length} conexiones; lo seleccionado está resaltado`}><defs><marker id="analysis-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="currentColor" /></marker></defs>
    {edges.map((e)=>{const a=pos.get(e.from);const b=pos.get(e.to);if(!a||!b)return null;const hi=highlightedEdges.has(e.id);return <line key={e.id} className={`qc-route-svg__edge${hi?' qc-edge--highlight':''}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} markerEnd={e.tipo==='DIRECTED'||hasDirected ? 'url(#analysis-arrow)' : undefined} />;})}
    {nodes.map((id)=>{const p=pos.get(id)!;const hi=highlightedNodes.has(id);return <g key={id} className={hi?'qc-node--highlight':''}><circle className="qc-route-svg__node" cx={p.x} cy={p.y} r="22" /><text x={p.x} y={p.y+36} textAnchor="middle" fontSize="10">{nodeName(id).slice(0,18)}</text></g>;})}
  </svg><p className="dc__sources dc__sources--small">Flecha = conexión dirigida; sin flecha = conexión no dirigida. Nodos y aristas resaltados. Datos de ejemplo.</p></div>;
}

function nodesForEdges(edges:AnalysisEdge[],edgeIds:string[]):Set<string>{const ids=new Set(edgeIds);const out=new Set<string>();for(const e of edges){if(ids.has(e.id)){out.add(e.from);out.add(e.to);}}return out;}