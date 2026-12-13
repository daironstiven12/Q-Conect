export interface ChatMensaje { rol: 'usuario' | 'asistente'; texto: string; }

export interface ChatService { enviar(mensaje: string, historial: ChatMensaje[]): Promise<string>; }

const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));
const CORTESIA = '¡Claro! Puedo ayudarte con lugares, cultura, comida, rutas o fiestas del Chocó y Quibdó. ¿Qué te gustaría saber?';
const SALUDO = CORTESIA;

export class MockChatService implements ChatService {
  async enviar(mensaje: string): Promise<string> {
    await delay();
    const q = mensaje.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    // keyword matching against test destinos
    const { destinos } = await import('../../mocks/destinos');
    const hits = destinos.filter((d) => q.includes(d.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')) || (d.category==='cultural'&&q.includes('cultura')) || (d.category==='natural'&&q.includes('naturaleza')) || q.includes(d.reseña.toLowerCase().slice(0,20)));
    if (hits.length) { const d=hits[0]!; return `Te recomiendo **${d.name}**: ${d.reseña.slice(0,120)}… [Ver destino](/destinos/${d.id}). Conexiones de referencia en [Rutas](/rutas).`; }
    if (/tutunendo|pacurita|quibdo|catedral|parque|rio|atrato|naturaleza|cultura|comida|fiesta|ruta/.test(q)) { const d=destinos[0]!; return `Puedes empezar por [${d.name}](/destinos/${d.id}) o ver [Destinos](/destinos).`; }
    return CORTESIA;
  }
}

export class HttpChatService implements ChatService { constructor(private apiUrl: string) {} async enviar(mensaje: string, historial: ChatMensaje[]): Promise<string> { const res=await fetch(`${this.apiUrl}/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mensaje,historial})}); if(!res.ok) throw new Error('error'); const data=await res.json() as {respuesta?:string}; return data.respuesta ?? ''; } }

export { SALUDO, CORTESIA };
