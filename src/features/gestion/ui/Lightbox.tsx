import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { Modal } from './Modal';

export interface LightboxItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  info?: ReactNode;
}

/** Enlarged photo viewer with previous / next (buttons and ← →). */
export function Lightbox({ items, start, onClose }: { items: LightboxItem[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = items.length;
  const cur = items[Math.min(i, n - 1)];
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % n);
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + n) % n);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [n]);
  if (!cur) return null;
  return (
    <Modal open onClose={onClose} size="xl" icon={<Images size={20} aria-hidden="true" />} title={cur.title} description={n > 1 ? `Foto ${Math.min(i, n - 1) + 1} de ${n} · usa ← y → para navegar` : undefined}>
      <div className="gx-lightbox">
        <div className="gx-lightbox__stage">
          {n > 1 && (
            <button type="button" className="gx-lightbox__nav gx-lightbox__nav--prev" onClick={() => setI((x) => (x - 1 + n) % n)} aria-label="Foto anterior">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
          )}
          <img src={cur.src} alt={cur.alt} className="gx-lightbox__img" />
          {n > 1 && (
            <button type="button" className="gx-lightbox__nav gx-lightbox__nav--next" onClick={() => setI((x) => (x + 1) % n)} aria-label="Foto siguiente">
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          )}
        </div>
        {cur.info && <div className="gx-lightbox__info">{cur.info}</div>}
      </div>
    </Modal>
  );
}
