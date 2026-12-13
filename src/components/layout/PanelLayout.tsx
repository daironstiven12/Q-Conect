import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthProvider';
import { PanelVideoFondo } from './PanelVideoFondo';

export interface PanelNavItem { to: string; label: string; icon?: ReactNode; }

/** Layout `Panel` FaseK1: sidebar flotante + topbar + bento; no logic/data changes. */
export function PanelLayout({ titulo, enlaces, children, descripcion }: { titulo: string; enlaces: PanelNavItem[]; children: ReactNode; descripcion?: string }) {
  const { user, cerrarSesion } = useAuth(); const navigate = useNavigate(); const location=useLocation(); const [abierto,setAbierto]=useState(false); const [accountOpen,setAccountOpen]=useState(false);
  const asideRef=useRef<HTMLElement|null>(null);const menuToggleRef=useRef<HTMLButtonElement|null>(null);const accountRef=useRef<HTMLDivElement|null>(null);const accountToggleRef=useRef<HTMLButtonElement|null>(null);const backdropRef=useRef<HTMLDivElement|null>(null);
  const rol = user?.rol==='superadministrador' ? 'Superadministrador' : user?.rol==='gestor_conectividad' ? 'Gestor de conectividad' : 'Usuario';
  const accountName = `${user?.nombre ?? ''} ${user?.apellido ?? ''}`.trim() || 'Cuenta';

  useEffect(()=>{ if(!abierto)return; const previous=document.activeElement as HTMLElement|null; const firstFocusable=()=>asideRef.current?.querySelector<HTMLElement>('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'); const timer=window.setTimeout(()=>firstFocusable()?.focus(),30);
    function onKey(event:KeyboardEvent){ if(event.key==='Escape'){event.preventDefault();setAbierto(false);menuToggleRef.current?.focus();return;} if(event.key!=='Tab')return; const focusables=[...(asideRef.current?.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')??[])].filter((x)=>!x.hasAttribute('disabled')); if(!focusables.length)return; const first=focusables[0]!;const last=focusables[focusables.length-1]!;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();} }
    function onPointerDown(event:PointerEvent){ const target=event.target as Node|null; if(!target)return; if(asideRef.current?.contains(target)||menuToggleRef.current?.contains(target))return; setAbierto(false); }
    document.addEventListener('keydown',onKey);document.addEventListener('pointerdown',onPointerDown); const prevOverflow=document.body.style.overflow; document.body.style.overflow='hidden'; return()=>{window.clearTimeout(timer);document.removeEventListener('keydown',onKey);document.removeEventListener('pointerdown',onPointerDown);document.body.style.overflow=prevOverflow;previous?.focus?.();}; },[abierto]);
  useEffect(()=>{ if(!accountOpen)return; function onKey(event:KeyboardEvent){if(event.key==='Escape'){setAccountOpen(false);accountToggleRef.current?.focus();}} function onPointerDown(event:PointerEvent){if(!accountRef.current?.contains(event.target as Node))setAccountOpen(false);} document.addEventListener('keydown',onKey);document.addEventListener('pointerdown',onPointerDown);return()=>{document.removeEventListener('keydown',onKey);document.removeEventListener('pointerdown',onPointerDown);}; },[accountOpen]);
  useEffect(()=>{setAbierto(false);setAccountOpen(false);},[location.pathname]); // eslint-disable-line react-hooks/set-state-in-effect

  async function logout(){ await cerrarSesion(); navigate('/',{replace:true}); }

  return <div className={`qc-panel qc-panel--k1${abierto?' is-menu-open':''}`}>
    <header className="qc-panel__top qc-panel__top--k1">
      <button ref={menuToggleRef} type="button" className="nav-toggle qc-panel__menu-toggle" aria-expanded={abierto} aria-controls="qc-panel-side" aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} onClick={()=>setAbierto((o)=>!o)}>{abierto ? <X size={20} aria-hidden="true"/> : <Menu size={20} aria-hidden="true"/>}</button>
      <nav className="qc-panel__crumbs" aria-label="Migas de pan"><Link to="/">Inicio</Link><span aria-hidden="true">/</span><span>{titulo}</span></nav>
      <span className="qc-panel__top-spacer" />
      <span className={`qc-role-badge qc-role-badge--${user?.rol??'usuario'}`}>{rol}</span>
      <div className="qc-panel__account" ref={accountRef}>
        <button ref={accountToggleRef} type="button" className="qc-panel__account-btn" onClick={()=>setAccountOpen((o)=>!o)} aria-expanded={accountOpen} aria-label="Menú de cuenta"><User size={17} aria-hidden="true" /><span>{accountName}</span></button>
        {accountOpen && <div className="qc-panel__account-menu"><Link to="/perfil" onClick={()=>setAccountOpen(false)}>Perfil</Link><button type="button" onClick={()=>void logout()}><LogOut size={15} aria-hidden="true" /> Cerrar sesión</button></div>}
      </div>
    </header>

    {abierto && <div ref={backdropRef} className="qc-panel__backdrop" aria-hidden="true" onClick={()=>setAbierto(false)} />}
    <aside id="qc-panel-side" className={`qc-panel__side qc-panel__side--k1${abierto ? ' is-open' : ''}`} ref={asideRef} aria-label="Menú del panel">
      <PanelVideoFondo />
      <Link className="qc-panel__brand" to="/panel" aria-label="Q-Conecta — panel" onClick={()=>setAbierto(false)}><img src="/logo-nombre-blanco.webp" alt="Q-Conecta" /></Link>
      <nav aria-label="Panel" className="qc-panel__nav"><ul>{enlaces.map((e)=><li key={e.to}><NavLink to={e.to} end={e.to==='/panel'} onClick={()=>setAbierto(false)} className={({isActive})=>isActive?'is-active':''} aria-label={e.label}>{e.icon}<span className="qc-panel__nav-label">{e.label}</span><span className="qc-panel__nav-indicator" aria-hidden="true" /></NavLink></li>)}</ul></nav>
      <button type="button" className="qc-panel__logout" onClick={()=>void logout()}><LogOut size={16} aria-hidden="true"/><span>Cerrar sesión</span></button>
    </aside>

    <main className="qc-panel__main qc-panel__main--k1">
      <section className="qc-panel__section-header"><div><h1>{titulo}</h1>{descripcion ? <p>{descripcion}</p> : null}</div></section>
      {children}
    </main>
  </div>;
}
