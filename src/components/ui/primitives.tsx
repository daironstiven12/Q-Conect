import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from 'react';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) { return <div className="qc-page-message" role="status"><p>{texto}</p></div>; }
export function EstadoError({ mensaje, onReintentar }: { mensaje?: string; onReintentar?: () => void }) { return <div className="qc-alert qc-alert--error" role="alert"><p>{mensaje ?? 'Ocurrió un error.'}</p>{onReintentar && <button type="button" className="btn qc-btn-secondary" onClick={onReintentar}>Reintentar</button>}</div>; }
export function EstadoVacio({ mensaje = 'No hay resultados.' }: { mensaje?: string }) { return <p className="qc-empty" role="status">{mensaje}</p>; }

export function Boton({ variante = 'principal', cargando, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'principal' | 'secundario' | 'peligro'; cargando?: boolean }) {
  const cls = variante === 'peligro' ? 'qc-btn-danger' : variante === 'secundario' ? 'qc-btn-secondary' : 'qc-btn-primary';
  return <button type="button" className={`btn ${cls}`} disabled={cargando || rest.disabled} aria-busy={cargando} {...rest}>{cargando ? 'Cargando…' : children}</button>;
}

export function CampoTexto({ label, error, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const fid = id ?? rest.name ?? label; return (<label className="qc-field"><span>{label}</span><input id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : undefined} {...rest} />{error && <span className="qc-err" id={`${fid}-err`}>{error}</span>}</label>);
}
export function CampoArea({ label, error, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string }) { const fid=id??rest.name??label; return (<label className="qc-field"><span>{label}</span><textarea id={fid} aria-invalid={!!error} {...rest} />{error && <span className="qc-err">{error}</span>}</label>); }
export function Selector({ label, error, id, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; children: ReactNode }) { const fid=id??rest.name??label; return (<label className="qc-field"><span>{label}</span><select id={fid} aria-invalid={!!error} {...rest}>{children}</select>{error && <span className="qc-err">{error}</span>}</label>); }
export function CasillaVerificacion({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) { return (<label className="qc-check"><input type="checkbox" {...rest} /> {label}</label>); }
export function Interruptor({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) { return (<label className="qc-switch"><input type="checkbox" checked={checked} onChange={(e)=>onChange(e.target.checked)} /> {label}</label>); }

export function Aviso({ tipo = 'info', children }: { tipo?: 'success' | 'error' | 'info'; children: ReactNode }) { const cls = tipo==='error' ? 'qc-alert--error' : 'qc-alert--info'; return <div className={`qc-alert ${cls}`} role={tipo==='error' ? 'alert' : 'status'} aria-live="polite">{children}</div>; }

export function Insignia({ variante = 'info', children }: { variante?: 'verificacion' | 'disponibilidad' | 'activo' | 'inactivo' | 'info'; children: ReactNode }) { return <span className={`qc-badge qc-badge--${variante}`}>{children}</span>; }

export function Paginacion({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) { const pages = Math.max(1, Math.ceil(total / pageSize)); return (<nav className="qc-pagination" aria-label="Paginación"><button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button><span> {page} / {pages} </span><button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}>Siguiente</button></nav>); }
