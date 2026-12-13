import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { DestinoPlaceholder } from '../../components/common/DestinoPlaceholder';
import { IMAGEN_ILUSTRATIVA } from '../../mocks/destinos';

interface DestinoGalleryProps { images: readonly string[]; name: string; category?: string; placeholderLabel?: string }

/** Galería con ampliación por clic, teclado, Escape, flechas, swipe y restauración de foco. */
export function DestinoGallery({ images: sources, name, category, placeholderLabel = IMAGEN_ILUSTRATIVA }: DestinoGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // Una imagen que no carga se retira; sin ninguna queda la ilustración.
  const [failed, setFailed] = useState<readonly string[]>([]);
  const images = sources.filter((src) => !failed.includes(src));
  const markFailed = (src: string) => setFailed((list) => (list.includes(src) ? list : [...list, src]));
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const isOpen = openIndex !== null;
  const current = openIndex === null ? null : images[openIndex] ?? null;
  const total = images.length;

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpenIndex(null); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setOpenIndex((i) => (i === null ? i : (i - 1 + total) % total)); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setOpenIndex((i) => (i === null ? i : (i + 1) % total)); }
      else if (e.key === 'Home') { e.preventDefault(); setOpenIndex(0); }
      else if (e.key === 'End') { e.preventDefault(); setOpenIndex(total - 1); }
    };
    document.addEventListener('keydown', onKey, true);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => document.querySelector<HTMLElement>('.qc-lightbox .dc__close')?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey, true); document.body.style.overflow = prev; window.clearTimeout(timer); };
  }, [openIndex, total]);

  useEffect(() => { if (openIndex === null) triggerRef.current?.focus(); }, [openIndex]);

  if (total === 0) {
    return (
      <span className="qc-dest-card__img dc__cover dc__gallery">
        <DestinoPlaceholder category={category} name={name} />
        <span className="dc__illustrative-badge">{placeholderLabel}</span>
      </span>
    );
  }

  function move(delta: number) { setOpenIndex((i) => (i === null ? i : (i + delta + total) % total)); }
  function close() { setOpenIndex(null); }

  return (
    <>
      <div className="dc__gallery dc__cover">
        <button type="button" className="qc-gallery-open" ref={triggerRef} onClick={(e) => { triggerRef.current = e.currentTarget; setOpenIndex(0); }} aria-label={`Ampliar foto de ${name}`}>
          <img src={images[0]} alt={name} onError={() => markFailed(images[0] ?? '')} className={category === 'historica' || name.toLowerCase().includes('catedral') ? 'qc-obj-30' : ''} />
        </button>
        <span className="dc__illustrative-badge">Foto referencial</span>
        {total > 1 && <span className="qc-gallery-count">{total} fotos</span>}
      </div>

      {/* Miniaturas del resto; la primera sirve de portada. */}
      {total > 1 && (
        <div className="dc__gallery-row" aria-label="Galería de fotos">
          {images.slice(0, 6).map((src, i) => <button key={src} type="button" onClick={() => setOpenIndex(i)} aria-label={`Ampliar foto ${i + 1} de ${name}`}><img src={src} alt="" onError={() => markFailed(src)} /></button>)}
        </div>
      )}

      {isOpen && current && (
        <div className="dc__overlay qc-lightbox" role="dialog" aria-modal="true" aria-labelledby="qc-lightbox-title" onClick={close}>
          <div className="dc__panel qc-lightbox__panel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="dc__close" onClick={close} aria-label="Cerrar ampliación"><X size={20} aria-hidden="true" /></button>
            <h3 id="qc-lightbox-title">{name}</h3>
            <div
              className="qc-lightbox__stage"
              onTouchStart={(e) => { const t = e.touches[0]; touchStart.current = t ? { x: t.clientX, y: t.clientY } : null; }}
              onTouchEnd={(e) => { const t = e.changedTouches[0]; const start = touchStart.current; touchStart.current = null; if (!t || !start) return; const dx = t.clientX - start.x; const dy = t.clientY - start.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? -1 : 1); }}
            >
              <img src={current} alt={`${name} — foto ${(openIndex ?? 0) + 1}`} />
            </div>
            {total > 1 && <div className="dc__panel-actions">
              <button type="button" className="btn qc-btn-secondary" onClick={() => move(-1)}><ChevronLeft size={16} aria-hidden="true" /> Anterior</button>
              <span aria-live="polite">{(openIndex ?? 0) + 1} / {total}</span>
              <button type="button" className="btn qc-btn-secondary" onClick={() => move(1)}>Siguiente <ChevronRight size={16} aria-hidden="true" /></button>
            </div>}
            <p className="dc__sources dc__sources--small">Teclado: Escape cierra; flechas recorren. Gesto: deslizar izquierda/derecha.</p>
          </div>
        </div>
      )}
    </>
  );
}

/** Compartir enlace con Web Share; copiar enlace como alternativa. */
export function CompartirDestino({ title, url }: { title: string; url: string }) {
  const [mensaje, setMensaje] = useState('');
  async function share() {
    setMensaje('');
    try {
      if (navigator.share) { await navigator.share({ title, url }); setMensaje('Enlace compartido.'); return; }
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); setMensaje('Enlace copiado.'); return; }
      window.prompt('Copia este enlace:', url); setMensaje('Copia el enlace mostrado.');
    } catch (err) { if ((err as Error).name !== 'AbortError') setMensaje('No se pudo compartir. Copia el enlace manualmente.'); }
  }
  return <div className="qc-share"><button type="button" className="btn qc-btn-secondary" onClick={share}>Compartir enlace</button>{mensaje && <p className="qc-alert qc-alert--info" role="status">{mensaje}</p>}</div>;
}

/** Formulario simulado: no envío, sin datos personales guardados. */
export function ReportarDatoIncorrecto({ destinoNombre }: { destinoNombre: string }) {
  const [abierto, setAbierto] = useState(false); const [mensaje, setMensaje] = useState('');
  return (
    <div className="qc-reportar">
      <button type="button" className="btn qc-btn-secondary" aria-expanded={abierto} onClick={() => { setAbierto((v) => !v); setMensaje(''); }}>Reportar dato incorrecto</button>
      {abierto && <form className="qc-form" noValidate onSubmit={(e) => { e.preventDefault(); setMensaje('Pronto disponible.'); }}>
        <p className="dc__sources--small">Ayuda a corregir <strong>{destinoNombre}</strong>. Formulario simulado.</p>
        <label className="qc-field"><span>¿Qué dato está incorrecto?</span><textarea required maxLength={500} /></label>
        <label className="qc-field"><span>Correo (opcional)</span><input type="email" autoComplete="email" /></label>
        <button type="submit" className="btn qc-btn-primary">Enviar reporte</button>
        {mensaje && <p className="qc-alert qc-alert--info" role="status">{mensaje}</p>}
      </form>}
    </div>
  );
}