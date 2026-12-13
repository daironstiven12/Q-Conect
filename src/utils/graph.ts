import { QUIBDO_CENTER_ID, SIN_DATO_REGISTRADO, destinos, nodeById, referenceConnections, type ConnectionOption, type TravelMedium } from '../mocks/destinos';

export type Medio = TravelMedium;

export interface WeightedEdge {
  to: string;
  medio: TravelMedium;
  distanciaKm: number | null;
  tiempoMin: number | null;
  costoCop: number | null;
  disponibilidad: string;
  condiciones: string;
}
export interface GraphEdge extends WeightedEdge { from: string; }

function transportEdgeCanonical(to: string, o: ConnectionOption): WeightedEdge {
  return { to, medio: o.medio, distanciaKm: o.distanciaKm, tiempoMin: o.tiempoMin, costoCop: o.costoCop ?? null, disponibilidad: o.disponibilidad ?? SIN_DATO_REGISTRADO, condiciones: o.condiciones ?? SIN_DATO_REGISTRADO };
}

/** Build graph honoring DIRECTED / UNDIRECTED + options per sentido. */
export function buildGraph(): Map<string, WeightedEdge[]> {
  const g = new Map<string, WeightedEdge[]>();
  const add = (a: string, e: WeightedEdge) => { if (!g.has(a)) g.set(a, []); g.get(a)!.push(e); };
  const ensure = (id: string) => { if (!g.has(id)) g.set(id, []); };
  const emptyOption = (medio: TravelMedium = 'no especificado'): ConnectionOption => ({ medio, distanciaKm: null, tiempoMin: null, costoCop: null, disponibilidad: SIN_DATO_REGISTRADO, condiciones: SIN_DATO_REGISTRADO });
  const costoCopOf = (o: ConnectionOption): number | null => o.costoCop ?? null;

  function addDirection(a: string, b: string, options: readonly ConnectionOption[]) {
    const opts = options.length ? options : [];
    for (const o of opts) { const e=transportEdgeCanonical(b,o); e.costoCop = costoCopOf(o); add(a,e); }
    return opts;
  }

  ensure(QUIBDO_CENTER_ID);
  for (const c of referenceConnections) {
    ensure(c.from); ensure(c.to);
    addDirection(c.from, c.to, c.opcionesIda ?? []);
    if (c.tipo === 'UNDIRECTED') addDirection(c.to, c.from, c.opcionesVuelta ?? []);
    else if (c.opcionesVuelta?.length) { /* DIRECTED no inventa vuelta. */ }
  }

  // also incorporate per-destination reference connections (no invented data; 'conexión de referencia')
  for (const d of destinos) {
    ensure(d.id);
    for (const cid of d.connections) {
      if (cid === d.id) continue;
      ensure(cid);
      const existingForward = (g.get(d.id) ?? []).some((e) => e.to === cid);
      const existingReverse = (g.get(cid) ?? []).some((e) => e.to === d.id);
      if (!existingForward) addDirection(d.id, cid, [emptyOption()]);
      if (!existingReverse) addDirection(cid, d.id, [emptyOption()]); // legacy per-destination links are UNDIRECTED
    }
  }
  return g;
}

export function nodeName(id: string): string { return id === QUIBDO_CENTER_ID ? 'Quibdó' : nodeById(id)?.name ?? id; }

/** BFS shortest path (fewest hops). Returns node ids incl ends, or null. */
export function bfsPath(origin: string, target: string, medio?: TravelMedium): string[] | null {
  if (origin === target) return [origin];
  const g = buildGraph(); if (!g.has(origin) || !g.has(target)) return null;
  const queue = [origin]; const prev = new Map<string, string | null>([[origin, null]]);
  while (queue.length) {
    const cur = queue.shift()!; if (cur === target) break;
    for (const e of g.get(cur) ?? []) { if (medio && e.medio !== medio) continue; if (!prev.has(e.to)) { prev.set(e.to, cur); queue.push(e.to); } }
  }
  if (!prev.has(target)) return null;
  return reconstruct(prev, target);
}

export type WeightKey = 'distanciaKm' | 'tiempoMin' | 'costoCop';

export interface WeightedResult { path: string[]; total: number | null; complete: boolean; missing: number; }

/** Dijkstra minimizing `key`. Hops with missing datum are NOT assumed/zero-summed; `complete=false`. */
export function dijkstra(origin: string, target: string, key: WeightKey, medio?: TravelMedium): WeightedResult | null {
  const g = buildGraph(); if (!g.has(origin) || !g.has(target)) return null;
  const INF = Infinity; const dist = new Map<string, number>([[origin, 0]]); const prev = new Map<string, string | null>([[origin, null]]);
  const visited = new Set<string>(); const nodes = [...g.keys()];
  while (true) {
    let u: string | null = null; let best = INF;
    for (const n of nodes) { if (!visited.has(n) && (dist.get(n) ?? INF) < best) { best = dist.get(n)!; u = n; } }
    if (u === null) break; visited.add(u); if (u === target) break;
    for (const e of g.get(u) ?? []) { if (medio && e.medio !== medio) continue; const w = e[key]; if (w === null || w === undefined || !Number.isFinite(w)) continue; const alt=(dist.get(u)??INF)+w; if (alt < (dist.get(e.to) ?? INF)) { dist.set(e.to,alt); prev.set(e.to,u); } }
  }
  if (!prev.has(target) && origin !== target) return null;
  const path = origin === target ? [origin] : reconstruct(prev,target); let complete=true; let total=0;
  for (let i=1;i<path.length;i++){ const edge=findEdge(g,path[i-1]!,path[i]!); const w=edge?.[key]; if (w==null || !Number.isFinite(w)) complete=false; else total+=w; }
  return { path, total: complete ? total : null, complete, missing: complete ? 0 : Math.max(0,path.length-1) };
}

export function routeTotal(edges: readonly WeightedEdge[], key: WeightKey): number | null { let total=0; for (const e of edges){ const v=e[key]; if(v==null || !Number.isFinite(v)) return null; total += v; } return total; }
export function hasPath(origin: string, target: string, medio?: TravelMedium): boolean { return bfsPath(origin,target,medio) !== null; }

export function findEdge(g: Map<string, WeightedEdge[]>, a: string, b: string, medio?: TravelMedium): WeightedEdge | undefined { return (g.get(a) ?? []).find((e) => e.to === b && (!medio || e.medio===medio)); }

export interface RouteCandidate { id: number; nodos: string[]; aristas: GraphEdge[]; }

/** Enumerar rutas simples; ordenar con Dijkstra-like comparison; BFS/Dijkstra reutilizados. Up to `limit`. */
export function findRoutes(origin: string, target: string, key: WeightKey, medio?: TravelMedium, limit = 3): RouteCandidate[] {
  if (origin===target) return [{ id:0, nodos:[origin], aristas:[] }];
  const g=buildGraph(); if(!g.has(origin)||!g.has(target)) return [];
  const found: RouteCandidate[]=[]; let id=0;
  const dfs=(cur:string,nodos:string[],aristas:GraphEdge[],visited:Set<string>)=>{
    if(found.length > 250) return;
    if(cur===target){ found.push({ id:id++, nodos:[...nodos], aristas:[...aristas] }); return; }
    for(const e of g.get(cur) ?? []) { if(medio && e.medio!==medio) continue; if(visited.has(e.to)) continue; visited.add(e.to); nodos.push(e.to); aristas.push({...e,from:cur}); dfs(e.to,nodos,aristas,visited); aristas.pop(); nodos.pop(); visited.delete(e.to); }
  };
  const visited=new Set([origin]); dfs(origin,[origin],[],visited);
  const complete=found.filter((r)=>routeTotal(r.aristas,key)!==null); const incomplete=found.filter((r)=>routeTotal(r.aristas,key)===null);
  const cmp=(a:RouteCandidate,b:RouteCandidate)=>{ const ta=routeTotal(a.aristas,key); const tb=routeTotal(b.aristas,key); if(ta==null && tb==null) return a.aristas.length-b.aristas.length; if(ta==null) return 1; if(tb==null) return -1; return ta-tb || a.aristas.length-b.aristas.length; };
  return [...complete.sort(cmp), ...incomplete.sort(cmp)].slice(0,limit).map((r,i)=>({...r,id:i}));
}

function reconstruct(prev: Map<string, string | null>, target: string): string[] { const path:string[]=[]; let cur:string|null=target; while(cur!==null){path.push(cur);cur=prev.get(cur)??null;} return path.reverse(); }
// --- FASE D: análisis de red (cálculo local, sin inventar conexiones) ---
export type AnalysisConnectionType = 'DIRECTED' | 'UNDIRECTED';
export interface AnalysisEdge { id: string; from: string; to: string; tipo: AnalysisConnectionType; }
export interface NodeDegree { id: string; nombre: string; grado: number; entrada: number; salida: number; }
export interface NetworkAnalysis { nodes:string[]; edges:AnalysisEdge[]; connected:boolean; components:string[][]; degrees:NodeDegree[]; connections:number; }

export function buildAnalysisEdges(): { nodes:string[]; edges:AnalysisEdge[] } {
  const nodes=new Set<string>([QUIBDO_CENTER_ID]); const edges:AnalysisEdge[]=[]; let id=0;
  for(const d of destinos) nodes.add(d.id);
  const push=(from:string,to:string,tipo:AnalysisConnectionType)=>{nodes.add(from);nodes.add(to);edges.push({id:`e${id++}`,from,to,tipo});};
  const hasUndirected=(a:string,b:string)=>edges.some((e)=>e.tipo==='UNDIRECTED'&&((e.from===a&&e.to===b)||(e.from===b&&e.to===a)));
  const hasDirected=(a:string,b:string)=>edges.some((e)=>e.tipo==='DIRECTED'&&e.from===a&&e.to===b);
  const hasAny=(a:string,b:string,tipo:AnalysisConnectionType)=>tipo==='UNDIRECTED'?hasUndirected(a,b):hasDirected(a,b);
  for(const c of referenceConnections) push(c.from,c.to,c.tipo);
  for(const d of destinos) for(const cid of d.connections){
    if(cid===d.id) continue;
    if(!hasAny(d.id,cid,'UNDIRECTED')) push(d.id,cid,'UNDIRECTED'); // legacy per-destination links are UNDIRECTED
  }
  return {nodes:[...nodes],edges};
}

export function analyzeNetwork():NetworkAnalysis {
  const {nodes:rawNodes,edges}=buildAnalysisEdges(); const nodes=[...rawNodes].sort((a,b)=>nodeName(a).localeCompare(nodeName(b),'es')); const idSet=new Set(nodes);
  const degree=new Map<string,NodeDegree>(nodes.map((id)=>[id,{id,nombre:nodeName(id),grado:0,entrada:0,salida:0}]));
  const inc=(id:string,key:'grado'|'entrada'|'salida')=>{const d=degree.get(id);if(d)d[key]++;}; const undirectedAdj=new Map<string,string[]>(nodes.map((id)=>[id,[]]));
  for(const e of edges){
    if(!idSet.has(e.from)||!idSet.has(e.to))continue;
    undirectedAdj.get(e.from)!.push(e.to);undirectedAdj.get(e.to)!.push(e.from);
    if(e.tipo==='DIRECTED'){inc(e.from,'grado');inc(e.to,'grado');inc(e.from,'salida');inc(e.to,'entrada');}
    else {inc(e.from,'grado');inc(e.to,'grado');} // `entrada`/`salida` no aplican a UNDIRECTED.
  }
  const seen=new Set<string>();const components:string[][]=[];for(const id of nodes){if(seen.has(id))continue;const comp:string[]=[];const stack=[id];seen.add(id);while(stack.length){const cur=stack.pop()!;comp.push(cur);for(const nxt of undirectedAdj.get(cur)??[]){if(!seen.has(nxt)){seen.add(nxt);stack.push(nxt);}}}components.push(comp.sort((a,b)=>nodeName(a).localeCompare(nodeName(b),'es')));}
  const connected=components.length===1;
  return {nodes,edges,connected,components,degrees:[...degree.values()],connections:edges.length};
}

export interface SimpleCycle { id:number; nodes:string[]; edges:string[]; }

function canonicalCycle(cycleNodes:string[],tipo:AnalysisConnectionType):string { const body=cycleNodes.slice(0,-1);const rotations=(arr:string[])=>arr.map((_,i)=>[...arr.slice(i),...arr.slice(0,i)].join('→'));const forward=rotations(body);const reverse=rotations([...body].reverse());return [...(tipo==='UNDIRECTED'?[...forward,...reverse]:forward)].sort()[0]??body.join('→'); }

export function findSimpleCycles(limit=50,scanLimit=250):SimpleCycle[] { return findSimpleCyclesFrom(buildAnalysisEdges().edges,limit,scanLimit); }
export function findSimpleCyclesFrom(edges:readonly AnalysisEdge[],limit=50,scanLimit=250):SimpleCycle[] {
  const adj=new Map<string,AnalysisEdge[]>();const nodeSet=new Set<string>();for(const e of edges){nodeSet.add(e.from);nodeSet.add(e.to);if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from)!.push(e);if(e.tipo==='UNDIRECTED'){if(!adj.has(e.to))adj.set(e.to,[]);adj.get(e.to)!.push({...e,from:e.to,to:e.from});}}
  const found=new Map<string,SimpleCycle>();let scanned=0;const nodeCount=nodeSet.size;
  function dfs(start:string,cur:string,nodos:string[],edgeIds:string[],visited:Set<string>){if(found.size>=limit||scanned>=scanLimit)return;scanned++;for(const e of adj.get(cur)??[]){if(e.to===start&&nodos.length>=2){const cycN=[...nodos,start];const key=canonicalCycle(cycN,e.tipo);if(!found.has(key))found.set(key,{id:found.size,nodes:cycN,edges:[...edgeIds,e.id]});}else if(!visited.has(e.to)&&nodos.length<nodeCount){visited.add(e.to);nodos.push(e.to);edgeIds.push(e.id);dfs(start,e.to,nodos,edgeIds,visited);nodos.pop();edgeIds.pop();visited.delete(e.to);}if(found.size>=limit||scanned>=scanLimit)return;}}
  for(const start of [...nodeSet].sort()){if(found.size>=limit||scanned>=scanLimit)break;dfs(start,start,[start],[],new Set([start]));}
  return [...found.values()].slice(0,limit).map((c,i)=>({...c,id:i}));
}

export interface EulerResult { kind:'camino'|'circuito'; possible:boolean; reason:string; nodes:string[]; edges:string[]; conditions:string[]; }

function fail(kind:'camino'|'circuito',reason:string,conditions:string[]):EulerResult{return {kind,possible:false,reason,nodes:[],edges:[],conditions};}

function weaklyConnectedNonzero(nodes:string[],edges:AnalysisEdge[],nonzero:Set<string>):boolean{if(!nonzero.size)return true;const adj=new Map<string,string[]>(nodes.map((n)=>[n,[]]));for(const e of edges){adj.get(e.from)?.push(e.to);adj.get(e.to)?.push(e.from);}const start=[...nonzero][0]!;const seen=new Set([start]);const stack=[start];while(stack.length){const cur=stack.pop()!;for(const nxt of adj.get(cur)??[]){if(!seen.has(nxt)){seen.add(nxt);stack.push(nxt);}}}for(const n of nonzero){if(!seen.has(n))return false;}return true;}

export function eulerAnalysis(kind:'camino'|'circuito'):EulerResult{const {nodes,edges}=buildAnalysisEdges();return eulerAnalysisFrom(nodes,edges,kind);}

export function eulerAnalysisFrom(nodesInput:string[],edges:AnalysisEdge[],kind:'camino'|'circuito'):EulerResult {
  const nodes=[...new Set([...nodesInput,...edges.flatMap((e)=>[e.from,e.to])])];if(!edges.length)return fail(kind,'No hay conexiones registradas.',['Sin aristas']);
  const degree=new Map<string,{entrada:number;salida:number;grado:number}>(nodes.map((n)=>[n,{entrada:0,salida:0,grado:0}]));for(const e of edges){const a=degree.get(e.from)!;const b=degree.get(e.to)!;if(e.tipo==='DIRECTED'){a.salida++;b.entrada++;a.grado++;b.grado++;}else{a.grado++;b.grado++;a.salida++;a.entrada++;b.salida++;b.entrada++;}}
  const nonzero=new Set([...degree.entries()].filter(([,d])=>d.grado>0).map(([n])=>n));if(!weaklyConnectedNonzero(nodes,edges,nonzero))return fail(kind,'Las conexiones con grado no nulo no están conectadas.',['Componentes separados con conexiones']);
  const hasDirected=edges.some((e)=>e.tipo==='DIRECTED');const hasUndirected=edges.some((e)=>e.tipo==='UNDIRECTED');if(hasDirected&&hasUndirected)return fail(kind,'No se puede verificar una red mixta con esta condición simple.',['Grafo mixto']);
  let possible:boolean;let startCandidates:string[];const conditions:string[]=[];
  if(!hasDirected){
    const odd=[...degree.entries()].filter(([n])=>nonzero.has(n)).filter(([,d])=>d.grado%2===1).map(([n])=>n);possible=kind==='camino'?(odd.length===0||odd.length===2):odd.length===0;startCandidates=kind==='camino'&&odd.length===2?[odd[0]!]:[[...nonzero][0]!];conditions.push(...odd.map((n)=>`${nodeName(n)} grado impar`));conditions.push(kind==='camino'?'Camino: 0 nodos impares o 2 nodos impares.':'Circuito: todos los nodos con conexiones tienen grado par.');
  }else{
    const starts=[...degree.entries()].filter(([n])=>nonzero.has(n)).filter(([,d])=>d.salida-d.entrada===1).map(([n])=>n);const ends=[...degree.entries()].filter(([n])=>nonzero.has(n)).filter(([,d])=>d.entrada-d.salida===1).map(([n])=>n);const imbalanced=[...degree.entries()].filter(([n])=>nonzero.has(n)).filter(([,d])=>d.entrada!==d.salida).length;possible=kind==='circuito'?imbalanced===0:((starts.length===1&&ends.length===1&&imbalanced===2)||imbalanced===0);startCandidates=starts;conditions.push(kind==='camino'?'Dirigido: como máximo un inicio salida=entrada+1 y un final entrada=salida+1; resto equilibrado.':'Dirigido: entrada=salida en todos los nodos con conexiones.');
  }
  if(!possible)return fail(kind,'Los grados no cumplen la condición necesaria.',conditions);return eulerTrail(nodes,edges,kind,startCandidates[0],conditions);
}

function eulerTrail(nodesInput:string[],edges:AnalysisEdge[],kind:'camino'|'circuito',startHint?:string,conditions:string[]=[]):EulerResult{
  const local=new Map<string,AnalysisEdge[]>();const nodes=[...new Set(nodesInput)];for(const n of nodes)local.set(n,[]);for(const e of edges){local.get(e.from)!.push({...e});if(e.tipo==='UNDIRECTED')local.get(e.to)!.push({...e,from:e.to,to:e.from});}
  function removeEdge(e:AnalysisEdge){const list=local.get(e.from);if(!list)return;const i=list.findIndex((x)=>x.id===e.id&&x.to===e.to);if(i>=0)list.splice(i,1);if(e.tipo==='UNDIRECTED'){const revList=local.get(e.to);const j=revList?.findIndex((x)=>x.id===e.id&&x.to===e.from)??-1;if(revList&&j>=0)revList.splice(j,1);}}
  const start=startHint??edges[0]!.from;const nodeStack=[start];const edgeStack:string[]=[];const outNodes:string[]=[];const outEdges:string[]=[];while(nodeStack.length){const v=nodeStack[nodeStack.length-1]!;const adj=local.get(v)??[];if(adj.length){const e={...adj[0]!};removeEdge(e);nodeStack.push(e.to);edgeStack.push(e.id);}else{outNodes.push(nodeStack.pop()!);const eid=edgeStack.pop();if(eid)outEdges.push(eid);}}
  const nodos=outNodes.reverse();const trailEdges=outEdges.reverse();if(trailEdges.length!==edges.length)return fail(kind,'No se pudo recorrer todas las aristas por el sentido/conectividad.',conditions);return {kind,possible:true,reason:kind==='camino'?'Existe un camino de Euler.':'Existe un circuito de Euler.',nodes:nodos,edges:trailEdges,conditions};
}
