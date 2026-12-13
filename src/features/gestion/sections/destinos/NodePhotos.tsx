import { useId, useRef, useState } from 'react';
import { Expand, ImageOff, ImagePlus, Save, Star, Trash2 } from 'lucide-react';
import { destinationsService, useApiQuery } from '../../../destinations/api';
import type { NodePhotoDto } from '../../../territorial-map/api/schemas';
import { GestionError } from '../../data/store';
import { Button, IconButton } from '../../ui/controls';
import { ConfirmDialog, type ConfirmRequest } from '../../ui/Confirm';
import { Lightbox } from '../../ui/Lightbox';
import { useToast } from '../../ui/Toasts';
import { bytes } from '../../ui/format';
import { conErrores, type PermisosDestinos } from './shared';

/** Formatos que acepta POST /nodes/{id}/photos. */
const FORMATOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Fotografías del nodo (no del perfil turístico) con los endpoints reales. Cada acción se
 * guarda al momento: subir (nodes.create), descripción y principal (nodes.update) y
 * eliminar (nodes.delete). El backend ordena primero la principal y no admite otro orden.
 */
export function NodePhotos({ nodeId, nombre, permisos, onChanged }: { nodeId: number; nombre: string; permisos: PermisosDestinos; onChanged?: () => void }) {
  const toast = useToast();
  const photos = useApiQuery(`fotos-${nodeId}`, (signal) => destinationsService.photos(nodeId, signal));
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | 'subir' | null>(null);
  const [error, setError] = useState('');
  const list = photos.data ?? photos.previous ?? [];

  function changed(message: string) {
    toast(message);
    photos.reload();
    onChanged?.();
  }

  async function act(id: number | 'subir', operacion: () => Promise<unknown>, message: string) {
    setBusy(id);
    setError('');
    try {
      await conErrores(operacion);
      changed(message);
      return true;
    } catch (e) {
      setError(e instanceof GestionError ? e.message : 'No se pudo completar la acción.');
      return false;
    } finally {
      setBusy(null);
    }
  }

  function remove(p: NodePhotoDto, i: number) {
    setConfirm({
      title: `Eliminar la foto ${i + 1}`,
      message: <p>Se eliminará la fotografía del nodo «{nombre}». Esta acción no se puede deshacer.</p>,
      confirmLabel: 'Eliminar',
      danger: true,
      action: () => conErrores(() => destinationsService.deletePhoto(nodeId, p.id)),
      onDone: () => changed('Fotografía eliminada.'),
    });
  }

  return (
    <div className="gx-gallery-ed">
      {error && (
        <p className="gx-alert gx-alert--error" role="alert">
          {error}
        </p>
      )}
      {photos.error && !photos.data ? (
        <p className="gx-alert gx-alert--error" role="alert">
          {photos.error.message}{' '}
          <button type="button" className="gx-link-btn" onClick={photos.reload}>
            Reintentar
          </button>
        </p>
      ) : photos.loading && list.length === 0 ? (
        <p className="gx-muted" role="status">
          Cargando fotografías…
        </p>
      ) : list.length === 0 ? (
        <p className="gx-muted gx-gallery-ed__empty">Este nodo no tiene fotografías registradas.</p>
      ) : (
        <ol className="gx-gallery-ed__list" aria-label={`Fotografías de ${nombre}`}>
          {list.map((p, i) => (
            <PhotoItem
              key={p.id}
              photo={p}
              index={i}
              permisos={permisos}
              busy={busy === p.id}
              onView={() => setView(i)}
              onPrimary={() => act(p.id, () => destinationsService.updatePhoto(nodeId, p.id, { isPrimary: true }), 'Foto principal actualizada.')}
              onDescription={(text) => act(p.id, () => destinationsService.updatePhoto(nodeId, p.id, { description: text.trim() || null }), 'Descripción guardada.')}
              onDelete={() => remove(p, i)}
            />
          ))}
        </ol>
      )}
      {permisos.subirFotos && <UploadForm busy={busy === 'subir'} onPick={() => setError('')} onUpload={(file, description, isPrimary) => act('subir', () => destinationsService.uploadPhoto(nodeId, { file, description, isPrimary }), 'Fotografía cargada.')} />}
      {view !== null && list.length > 0 && (
        <Lightbox
          items={list.map((p, i) => ({ id: String(p.id), src: destinationsService.photoUrl(p), alt: p.description || `Foto ${i + 1} de ${nombre}`, title: nombre, info: p.description || undefined }))}
          start={view}
          onClose={() => setView(null)}
        />
      )}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function PhotoItem({ photo, index, permisos, busy, onView, onPrimary, onDescription, onDelete }: {
  photo: NodePhotoDto;
  index: number;
  permisos: PermisosDestinos;
  busy: boolean;
  onView: () => void;
  onPrimary: () => void;
  onDescription: (text: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const [text, setText] = useState(photo.description ?? '');
  const [broken, setBroken] = useState(false);
  const dirty = text.trim() !== (photo.description ?? '');
  return (
    <li className={`gx-gallery-ed__item ${photo.is_primary ? 'is-main' : ''}`}>
      <button type="button" className="gx-gallery-ed__thumb" onClick={onView} aria-label={`Ampliar foto ${index + 1}`}>
        {broken ? <ImageOff size={22} aria-label="La imagen no está disponible" /> : <img src={destinationsService.photoUrl(photo)} alt="" loading="lazy" onError={() => setBroken(true)} />}
        <Expand size={16} aria-hidden="true" className="gx-gallery-ed__zoom" />
        {photo.is_primary && <span className="gx-gallery-ed__main">Principal</span>}
      </button>
      <div className="gx-gallery-ed__meta">
        <label className="visually-hidden" htmlFor={`desc-${photo.id}`}>
          Descripción de la foto {index + 1}
        </label>
        <input
          id={`desc-${photo.id}`}
          className="gx-input gx-input--sm"
          value={text}
          maxLength={500}
          placeholder={permisos.editarFotos ? 'Descripción (opcional)' : 'Sin descripción'}
          readOnly={!permisos.editarFotos}
          onChange={(e) => setText(e.target.value)}
        />
        <span className="gx-cell-sub">
          {photo.mime_type} · {bytes(photo.file_size_bytes)}
        </span>
      </div>
      <div className="gx-gallery-ed__actions">
        {permisos.editarFotos && dirty && (
          <IconButton label={`Guardar descripción de la foto ${index + 1}`} disabled={busy} onClick={() => void onDescription(text)}>
            <Save size={16} aria-hidden="true" />
          </IconButton>
        )}
        {permisos.editarFotos && (
          <IconButton
            label={photo.is_primary ? 'Foto principal' : `Usar foto ${index + 1} como principal`}
            aria-pressed={photo.is_primary}
            className={photo.is_primary ? 'is-on' : ''}
            disabled={busy || photo.is_primary}
            onClick={onPrimary}
          >
            <Star size={16} aria-hidden="true" />
          </IconButton>
        )}
        {permisos.eliminarFotos && (
          <IconButton label={`Eliminar foto ${index + 1}`} tone="danger" disabled={busy} onClick={onDelete}>
            <Trash2 size={16} aria-hidden="true" />
          </IconButton>
        )}
      </div>
    </li>
  );
}

/** Carga de un archivo. El archivo solo se conserva hasta enviarlo; luego se descarta. */
function UploadForm({ busy, onPick, onUpload }: { busy: boolean; onPick: () => void; onUpload: (file: File, description: string | null, isPrimary: boolean) => Promise<boolean> }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [error, setError] = useState('');

  function choose(f: File | null) {
    // Al elegir otro archivo deja de valer el rechazo del servidor sobre el anterior.
    onPick();
    setError('');
    if (f && !FORMATOS.includes(f.type)) {
      setFile(null);
      setError('Formato no admitido. Usa una imagen JPEG, PNG, WebP o GIF.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    setFile(f);
  }

  async function submit() {
    if (!file) {
      setError('Selecciona una imagen.');
      return;
    }
    const ok = await onUpload(file, description.trim() || null, isPrimary);
    if (ok) {
      setFile(null);
      setDescription('');
      setIsPrimary(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="gx-fsec" role="group" aria-labelledby={`${id}-t`}>
      <p id={`${id}-t`} className="gx-field__label">
        <ImagePlus size={16} aria-hidden="true" /> Cargar fotografía
      </p>
      <label className="gx-field__label" htmlFor={`${id}-f`}>
        Archivo de imagen
      </label>
      <input ref={inputRef} id={`${id}-f`} type="file" className="gx-input" accept={FORMATOS.join(',')} aria-invalid={error ? true : undefined} aria-describedby={`${id}-h`} onChange={(e) => choose(e.target.files?.[0] ?? null)} />
      <p id={`${id}-h`} className={error ? 'gx-field__error' : 'gx-field__hint'}>
        {error || 'JPEG, PNG, WebP o GIF. El servidor rechaza los archivos que superan su tamaño máximo.'}
      </p>
      <label className="visually-hidden" htmlFor={`${id}-d`}>
        Descripción de la nueva foto
      </label>
      <input id={`${id}-d`} className="gx-input gx-input--sm" value={description} maxLength={500} placeholder="Descripción (opcional)" onChange={(e) => setDescription(e.target.value)} />
      <label className="gx-check-row">
        <input type="checkbox" checked={isPrimary} onChange={(e) => setIsPrimary(e.target.checked)} /> Usar como foto principal
      </label>
      <Button variant="secondary" size="sm" loading={busy} onClick={() => void submit()} icon={<ImagePlus size={16} aria-hidden="true" />}>
        Subir fotografía
      </Button>
    </div>
  );
}
