import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Expand, ImagePlus, Images, Star, Trash2 } from 'lucide-react';
import { fotosDeNodo, gestionApi, municipioNombreDeNodo, nodoById, nombreMunicipio, useGestion } from '../data/store';
import type { FotoNodo } from '../data/types';
import { BIBLIOTECA_IMAGENES } from '../data/demoData';
import { CATEGORIA_LABEL, TIPO_NODO_LABEL } from '../data/catalogs';
import { Modal } from '../ui/Modal';
import { ConfirmDialog, type ConfirmRequest } from '../ui/Confirm';
import { Button, FilterSelect, IconButton, SearchBox, TextAreaField } from '../ui/controls';
import { Combobox } from '../ui/Combobox';
import { Badge } from '../ui/Badge';
import { EmptyState, SectionHead, Toolbar } from '../ui/page';
import { Pagination } from '../ui/DataTable';
import { Lightbox } from '../ui/Lightbox';
import { useQueryState } from '../ui/useQueryState';
import { useToast } from '../ui/Toasts';
import { bytes, coincide } from '../ui/format';
import { rutaSeccion } from '../layout/secciones';
import { fromDrafts, toDrafts } from '../ui/galleryDrafts';

const PAGE = 12;

export function GaleriaSection() {
  const s = useGestion();
  const { get, patch } = useQueryState();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [view, setView] = useState<number | null>(null);
  const q = get('q');
  const mun = get('municipio');
  const asoc = get('asociacion');
  const nodo = get('nodo');
  const solo = get('principal');
  const reset = `${q}|${mun}|${asoc}|${nodo}|${solo}`;
  const [pager, setPager] = useState({ key: reset, page: 1 });

  const destinoDe = (f: FotoNodo) => s.destinos.find((d) => d.nodoId === f.nodoId);
  const munDe = (f: FotoNodo) => {
    const n = nodoById(s, f.nodoId);
    return n?.tipo === 'municipality' ? s.municipios.find((m) => m.nodoId === n.id)?.id : n?.municipioId;
  };
  const items = s.fotos.filter(
    (f) =>
      coincide(`${nodoById(s, f.nodoId)?.nombre ?? ''} ${f.descripcion ?? ''}`, q) &&
      (!mun || munDe(f) === mun) &&
      (!asoc || (asoc === 'destino') === Boolean(destinoDe(f))) &&
      (!nodo || f.nodoId === nodo) &&
      (!solo || f.principal),
  );
  const filtered = Boolean(q || mun || asoc || nodo || solo);
  const pages = Math.max(1, Math.ceil(items.length / PAGE));
  const page = Math.min(pager.key === reset ? pager.page : 1, pages);
  const slice = items.slice((page - 1) * PAGE, page * PAGE);

  function remove(f: FotoNodo) {
    setConfirm({
      title: 'Eliminar fotografía',
      message: <p>Se quitará la foto de «{nodoById(s, f.nodoId)?.nombre}». {f.principal && 'Era la foto principal: el nodo quedará sin portada hasta que elijas otra.'}</p>,
      confirmLabel: 'Eliminar',
      danger: true,
      action: () => gestionApi.eliminarFoto(f.id),
      onDone: () => toast('Fotografía eliminada.'),
    });
  }

  return (
    <div className="gx-section">
      <SectionHead
        description="Fotografías de nodos y destinos. Cada nodo puede tener una foto principal, usada como portada."
        actions={
          <Button variant="primary" icon={<ImagePlus size={17} aria-hidden="true" />} onClick={() => patch({ nuevo: '1' })}>
            Añadir fotografía
          </Button>
        }
      />
      <Toolbar count={`${items.length} de ${s.fotos.length} fotografías`} onClear={filtered ? () => patch({ q: null, municipio: null, asociacion: null, nodo: null, principal: null }) : undefined}>
        <SearchBox value={q} onChange={(v) => patch({ q: v || null })} placeholder="Buscar por lugar o descripción" label="Buscar fotografías" />
        <FilterSelect label="Filtrar por municipio" value={mun} onChange={(v) => patch({ municipio: v || null })}>
          <option value="">Todos los municipios</option>
          {s.municipios.map((m) => (
            <option key={m.id} value={m.id}>
              {nombreMunicipio(s, m)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filtrar por asociación" value={asoc} onChange={(v) => patch({ asociacion: v || null })}>
          <option value="">Nodos y destinos</option>
          <option value="destino">De destinos turísticos</option>
          <option value="nodo">Solo de nodos</option>
        </FilterSelect>
        <FilterSelect label="Filtrar fotos principales" value={solo} onChange={(v) => patch({ principal: v || null })}>
          <option value="">Todas las fotos</option>
          <option value="1">Solo principales</option>
        </FilterSelect>
        {nodo && (
          <button type="button" className="gx-chip" onClick={() => patch({ nodo: null })}>
            Nodo: {nodoById(s, nodo)?.nombre} <span aria-hidden="true">×</span>
            <span className="visually-hidden">(quitar filtro)</span>
          </button>
        )}
      </Toolbar>
      {items.length === 0 ? (
        <EmptyState
          title={filtered ? 'Ninguna fotografía coincide con los filtros' : 'Aún no hay fotografías'}
          action={!filtered ? <Button variant="primary" onClick={() => patch({ nuevo: '1' })}>Añadir fotografía</Button> : undefined}
        />
      ) : (
        <>
          <ul className="gx-photos" aria-label="Fotografías">
            {slice.map((f, i) => {
              const n = nodoById(s, f.nodoId);
              const d = destinoDe(f);
              return (
                <li key={f.id} className="gx-photo">
                  <button type="button" className="gx-photo__img" onClick={() => setView((page - 1) * PAGE + i)} aria-label={`Ampliar foto de ${n?.nombre}`}>
                    <img src={f.ruta} alt="" loading="lazy" />
                    <Expand size={18} aria-hidden="true" className="gx-photo__zoom" />
                    {f.principal && (
                      <span className="gx-photo__main">
                        <Star size={12} aria-hidden="true" /> Principal
                      </span>
                    )}
                  </button>
                  <div className="gx-photo__body">
                    <p className="gx-photo__title">
                      <Link to={`${rutaSeccion('nodos')}?ver=${f.nodoId}`}>{n?.nombre}</Link>
                    </p>
                    <p className="gx-cell-sub">
                      {n ? TIPO_NODO_LABEL[n.tipo] : ''} · {municipioNombreDeNodo(s, n)}
                    </p>
                    <div className="gx-badges">
                      {d ? (
                        <Badge tone="brand" dot={false}>
                          Destino {CATEGORIA_LABEL[d.categoria].toLowerCase()}
                        </Badge>
                      ) : (
                        <Badge tone="neutral" dot={false}>
                          Solo nodo
                        </Badge>
                      )}
                    </div>
                    {f.descripcion && <p className="gx-photo__desc">{f.descripcion}</p>}
                    <p className="gx-cell-sub">
                      {f.nombreArchivo} · {bytes(f.tamanoBytes)}
                    </p>
                  </div>
                  <div className="gx-photo__actions">
                    <IconButton label={f.principal ? `Es la foto principal de ${n?.nombre}` : `Usar como foto principal de ${n?.nombre}`} aria-pressed={f.principal} className={f.principal ? 'is-on' : ''} disabled={f.principal} onClick={() => gestionApi.marcarPrincipal(f.id).then(() => toast('Foto principal actualizada.'))}>
                      <Star size={16} aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Eliminar foto de ${n?.nombre}`} tone="danger" onClick={() => remove(f)}>
                      <Trash2 size={16} aria-hidden="true" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} pages={pages} total={items.length} pageSize={PAGE} unidad="fotografías" onPage={(p) => setPager({ key: reset, page: Math.min(Math.max(1, p), pages) })} />
        </>
      )}
      {view !== null && (
        <Lightbox
          items={items.map((f) => {
            const n = nodoById(s, f.nodoId);
            return {
              id: f.id,
              src: f.ruta,
              alt: f.descripcion ?? `Foto de ${n?.nombre}`,
              title: n?.nombre ?? 'Foto',
              info: (
                <>
                  {f.principal && <Badge tone="brand">Foto principal</Badge>} <span>{municipioNombreDeNodo(s, n)}</span>
                  {f.descripcion && <p>{f.descripcion}</p>}
                </>
              ),
            };
          })}
          start={view}
          onClose={() => setView(null)}
        />
      )}
      {get('nuevo') && <NuevaFoto onClose={() => patch({ nuevo: null })} />}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

function NuevaFoto({ onClose }: { onClose: () => void }) {
  const s = useGestion();
  const toast = useToast();
  const formId = useId();
  const [nodoId, setNodo] = useState('');
  const [ruta, setRuta] = useState('');
  const [descripcion, setDesc] = useState('');
  const [principal, setPrincipal] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const nodos = s.nodos.filter((n) => !n.archivadoEn).map((n) => ({ value: n.id, label: n.nombre, hint: `${TIPO_NODO_LABEL[n.tipo]} · ${municipioNombreDeNodo(s, n)}` }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!nodoId) err.nodoId = 'Selecciona el nodo de la fotografía.';
    if (!ruta) err.ruta = 'Elige una imagen.';
    setErrors(err);
    if (Object.keys(err).length) return;
    const img = BIBLIOTECA_IMAGENES.find((x) => x.ruta === ruta)!;
    const actuales = fromDrafts(toDrafts(fotosDeNodo(s, nodoId)));
    const esPrincipal = principal || !actuales.some((f) => f.principal);
    setBusy(true);
    try {
      await gestionApi.guardarFotos(nodoId, [
        ...actuales.map((f) => ({ ...f, principal: esPrincipal ? false : f.principal })),
        { ruta, nombreArchivo: ruta.split('/').pop() ?? 'imagen.webp', tipoMime: 'image/webp', tamanoBytes: img.tamanoBytes, descripcion: descripcion.trim() || img.descripcion, principal: esPrincipal },
      ]);
      toast('Fotografía añadida.');
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      size="lg"
      icon={<Images size={20} aria-hidden="true" />}
      title="Añadir fotografía"
      description="Modo demostración: elige una imagen local del proyecto (no se suben archivos)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={busy}>
            Añadir fotografía
          </Button>
        </>
      }
    >
      <form id={formId} className="gx-form" noValidate onSubmit={onSubmit}>
        <Combobox label="Nodo o destino" required value={nodoId} onChange={(v) => { setNodo(v); setErrors((e) => ({ ...e, nodoId: '' })); }} options={nodos} error={errors.nodoId || undefined} placeholder="Busca un lugar…" />
        <fieldset className="gx-choice" aria-invalid={errors.ruta ? true : undefined}>
          <legend className="gx-field__label">
            Imagen <span className="gx-req" aria-hidden="true">*</span>
          </legend>
          <div className="gx-picker__grid">
            {BIBLIOTECA_IMAGENES.map((img) => (
              <label key={img.ruta} className={`gx-picker__opt ${ruta === img.ruta ? 'is-on' : ''}`}>
                <input type="radio" name="img" className="visually-hidden" checked={ruta === img.ruta} onChange={() => { setRuta(img.ruta); setErrors((e) => ({ ...e, ruta: '' })); }} />
                <img src={img.ruta} alt="" loading="lazy" />
                <span>{img.descripcion}</span>
              </label>
            ))}
          </div>
          {errors.ruta && <p className="gx-field__error">{errors.ruta}</p>}
        </fieldset>
        <TextAreaField label="Descripción" rows={2} maxLength={500} value={descripcion} onChange={(e) => setDesc(e.target.value)} hint="Si la dejas vacía se usa la descripción de la imagen." />
        <label className="gx-check-row">
          <input type="checkbox" className="gx-check" checked={principal} onChange={(e) => setPrincipal(e.target.checked)} />
          Usar como foto principal del nodo
        </label>
      </form>
    </Modal>
  );
}
