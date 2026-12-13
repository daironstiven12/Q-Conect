import { useState } from 'react';
import { ArrowDown, ArrowUp, Expand, ImagePlus, Star, Trash2 } from 'lucide-react';
import { BIBLIOTECA_IMAGENES } from '../data/demoData';
import { draftKey, type FotoDraft } from './galleryDrafts';
import { IconButton } from './controls';
import { Lightbox } from './Lightbox';
import { bytes } from './format';


/**
 * Photo list editor: preview, main photo, reorder (↑/↓), remove and add demo
 * images from the project's local library (no uploads in demo mode).
 */
export function GalleryEditor({ fotos, onChange, nombre }: { fotos: FotoDraft[]; onChange: (f: FotoDraft[]) => void; nombre: string }) {
  const [picker, setPicker] = useState(false);
  const [view, setView] = useState<number | null>(null);

  const withMain = (list: FotoDraft[]) => (list.length && !list.some((f) => f.principal) ? list.map((f, i) => ({ ...f, principal: i === 0 })) : list);
  function move(i: number, d: number) {
    const next = [...fotos];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  }
  function add(img: (typeof BIBLIOTECA_IMAGENES)[number]) {
    onChange(
      withMain([
        ...fotos,
        { key: draftKey(), ruta: img.ruta, nombreArchivo: img.ruta.split('/').pop() ?? 'imagen.webp', tipoMime: 'image/webp', tamanoBytes: img.tamanoBytes, descripcion: img.descripcion, principal: false },
      ]),
    );
    setPicker(false);
  }

  return (
    <div className="gx-gallery-ed">
      {fotos.length === 0 ? (
        <p className="gx-muted gx-gallery-ed__empty">Sin fotografías. Añade una imagen de demostración para usarla como portada.</p>
      ) : (
        <ol className="gx-gallery-ed__list" aria-label={`Fotografías de ${nombre}`}>
          {fotos.map((f, i) => (
            <li key={f.key} className={`gx-gallery-ed__item ${f.principal ? 'is-main' : ''}`}>
              <button type="button" className="gx-gallery-ed__thumb" onClick={() => setView(i)} aria-label={`Ampliar foto ${i + 1}`}>
                <img src={f.ruta} alt="" loading="lazy" />
                <Expand size={16} aria-hidden="true" className="gx-gallery-ed__zoom" />
                {f.principal && <span className="gx-gallery-ed__main">Principal</span>}
              </button>
              <div className="gx-gallery-ed__meta">
                <label className="visually-hidden" htmlFor={`desc-${f.key}`}>
                  Descripción de la foto {i + 1}
                </label>
                <input
                  id={`desc-${f.key}`}
                  className="gx-input gx-input--sm"
                  value={f.descripcion ?? ''}
                  maxLength={500}
                  placeholder="Descripción (opcional)"
                  onChange={(e) => onChange(fotos.map((x) => (x.key === f.key ? { ...x, descripcion: e.target.value } : x)))}
                />
                <span className="gx-cell-sub">
                  {f.nombreArchivo} · {bytes(f.tamanoBytes)}
                </span>
              </div>
              <div className="gx-gallery-ed__actions">
                <IconButton label={f.principal ? 'Foto principal' : `Usar foto ${i + 1} como principal`} aria-pressed={f.principal} className={f.principal ? 'is-on' : ''} onClick={() => onChange(fotos.map((x) => ({ ...x, principal: x.key === f.key })))}>
                  <Star size={16} aria-hidden="true" />
                </IconButton>
                <IconButton label={`Subir foto ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={16} aria-hidden="true" />
                </IconButton>
                <IconButton label={`Bajar foto ${i + 1}`} disabled={i === fotos.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={16} aria-hidden="true" />
                </IconButton>
                <IconButton label={`Quitar foto ${i + 1}`} tone="danger" onClick={() => onChange(withMain(fotos.filter((x) => x.key !== f.key)))}>
                  <Trash2 size={16} aria-hidden="true" />
                </IconButton>
              </div>
            </li>
          ))}
        </ol>
      )}
      <button type="button" className="gx-btn gx-btn--secondary gx-btn--sm" aria-expanded={picker} onClick={() => setPicker((p) => !p)}>
        <ImagePlus size={16} aria-hidden="true" />
        <span>Añadir imagen de demostración</span>
      </button>
      {picker && (
        <div className="gx-picker" role="group" aria-label="Biblioteca de imágenes locales">
          <p className="gx-field__hint">Imágenes locales del proyecto (modo demostración; no se suben archivos).</p>
          <ul className="gx-picker__grid">
            {BIBLIOTECA_IMAGENES.map((img) => (
              <li key={img.ruta}>
                <button type="button" className="gx-picker__opt" onClick={() => add(img)}>
                  <img src={img.ruta} alt="" loading="lazy" />
                  <span>{img.descripcion}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {view !== null && (
        <Lightbox
          items={fotos.map((f, i) => ({ id: f.key, src: f.ruta, alt: f.descripcion || `Foto ${i + 1} de ${nombre}`, title: nombre, info: f.descripcion || undefined }))}
          start={view}
          onClose={() => setView(null)}
        />
      )}
    </div>
  );
}
