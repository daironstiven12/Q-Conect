import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Modal accesible: Escape, foco atrapado, restaurar foco, role=dialog, scroll. */
export function Modal({ abierto, onCerrar, titulo, children }: { abierto: boolean; onCerrar: () => void; titulo: string; children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null); const prevFocus = useRef<HTMLElement | null>(null);
  useEffect(() => { if (!abierto) return; prevFocus.current = document.activeElement as HTMLElement; const t=setTimeout(()=>panelRef.current?.querySelector<HTMLElement>('button,a,input,select,textarea,[tabindex]:not([tabindex="-1"])')?.focus(),50); return ()=>{clearTimeout(t); prevFocus.current?.focus?.();}; }, [abierto]);
  useEffect(() => { if (!abierto) return; const onKey=(e:KeyboardEvent)=>{ if(e.key==='Escape'){onCerrar();return;} if(e.key==='Tab'){ const f=panelRef.current?.querySelectorAll<HTMLElement>('button,a,input,select,textarea,[tabindex]:not([tabindex="-1"])'); if(!f||!f.length)return; const first=f[0]!; const last=f[f.length-1]!; if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();} else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();} } }; document.addEventListener('keydown',onKey); const prev=document.body.style.overflow; document.body.style.overflow='hidden'; return ()=>{document.removeEventListener('keydown',onKey); document.body.style.overflow=prev;}; }, [abierto,onCerrar]);
  if (!abierto) return null;
  return (
    <div className="dc__overlay" role="presentation" onClick={onCerrar}>
      <div className="dc__panel" role="dialog" aria-modal="true" aria-labelledby="qc-modal-title" ref={panelRef} onClick={(e)=>e.stopPropagation()}>
        <button type="button" className="dc__close" onClick={onCerrar} aria-label="Cerrar"><X size={20} aria-hidden="true" /></button>
        <h3 id="qc-modal-title">{titulo}</h3>{children}
      </div>
    </div>
  );
}

export function ModalConfirmacion({ abierto, onCerrar, onConfirmar, titulo, mensaje, confirmarTexto = 'Confirmar', peligro }: { abierto: boolean; onCerrar: () => void; onConfirmar: () => void; titulo: string; mensaje: string; confirmarTexto?: string; peligro?: boolean }) {
  return (<Modal abierto={abierto} onCerrar={onCerrar} titulo={titulo}><p>{mensaje}</p><div className="dc__panel-actions"><button type="button" className="btn qc-btn-secondary" onClick={onCerrar}>Cancelar</button><button type="button" className={peligro ? 'btn qc-btn-danger' : 'btn qc-btn-primary'} onClick={()=>{onConfirmar();onCerrar();}}>{confirmarTexto}</button></div></Modal>);
}
