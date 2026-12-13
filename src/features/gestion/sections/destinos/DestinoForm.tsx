import { useId } from 'react';
import { FileText, Images, Info, MapPin, Mountain, Tag } from 'lucide-react';
import { destinationsService, municipalityName, optionalText, useApiQuery, type DestinationUpdate } from '../../../destinations/api';
import { CategoryIcon } from '../../../territorial-map/components/categoryVisuals';
import type { CatalogItemDto, NodeDto, TouristDestinationDto } from '../../../territorial-map/api/schemas';
import { GestionError } from '../../data/store';
import { Modal } from '../../ui/Modal';
import { Badge } from '../../ui/Badge';
import { Button, FormSection, TextAreaField } from '../../ui/controls';
import { Combobox, type ComboOption } from '../../ui/Combobox';
import { useToast } from '../../ui/Toasts';
import { useFormState } from '../../ui/useFormState';
import { coord } from '../../ui/format';
import { NodePhotos } from './NodePhotos';
import { conErrores, type PermisosDestinos } from './shared';

/** Límite de las columnas de texto según el esquema del backend. */
const MAX_TEXTO = 10000;

/** Resumen del nodo asociado: el nombre, el tipo, el municipio y la ubicación son del nodo. */
export function NodoResumen({ node }: { node: NodeDto }) {
  const located = node.latitude !== null && node.longitude !== null;
  return (
    <div className="gx-nodecard">
      <MapPin size={18} aria-hidden="true" />
      <div>
        <p className="gx-nodecard__name">{node.name}</p>
        <p className="gx-nodecard__meta">
          {node.node_type.name} · Municipio: <strong>{municipalityName(node) ?? 'Sin municipio registrado'}</strong>
          {located && ` · ${coord(node.latitude)}, ${coord(node.longitude)}`}
        </p>
      </div>
      <Badge tone={located ? 'brand' : 'neutral'}>{located ? 'Con coordenadas' : 'Sin coordenadas'}</Badge>
    </div>
  );
}

/**
 * Registro (POST) o edición (PATCH) del perfil turístico. Al registrar se elige un nodo
 * existente y activo; el formulario no crea nodos. Al editar solo se envían la categoría,
 * la descripción y las observaciones que cambiaron. El estado de verificación lo fija el
 * backend (pendiente) y solo cambia al registrar una verificación.
 */
export function DestinoForm({ destino, categorias, permisos, onClose, onSaved }: {
  destino?: TouristDestinationDto;
  categorias: CatalogItemDto[];
  permisos: PermisosDestinos;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const formId = useId();
  const editing = Boolean(destino);
  const f = useFormState({
    nodoId: destino ? String(destino.node.id) : '',
    categoria: destino ? String(destino.category.id) : '',
    descripcion: destino?.description ?? '',
    observaciones: destino?.additional_observations ?? '',
  });
  const v = f.values;

  // Para registrar: nodos activos y cuáles ya tienen un perfil activo (los archivados los rechaza el backend con 409).
  const nodos = useApiQuery(editing ? null : 'gx-nodos-disponibles', (signal) =>
    Promise.all([destinationsService.nodes(signal), destinationsService.listAll(signal)]),
  );
  const [nodeList, perfiles] = nodos.data ?? [[], []];
  const ocupados = new Set(perfiles.map((d) => d.node.id));
  const opciones: ComboOption[] = nodeList.map((n) => ({
    value: String(n.id),
    label: n.name,
    hint: `${n.node_type.name} · ${municipalityName(n) ?? 'Sin municipio'}${ocupados.has(n.id) ? ' · ya tiene destino' : ''}`,
    disabled: ocupados.has(n.id),
  }));
  const nodo = destino?.node ?? nodeList.find((n) => String(n.id) === v.nodoId);

  function validar() {
    const errors: Record<string, string> = {};
    if (!v.nodoId) errors.nodoId = 'Selecciona el nodo asociado.';
    if (!v.categoria) errors.categoria = 'Selecciona la categoría principal.';
    if (Object.keys(errors).length) throw new GestionError('Revisa los campos marcados.', errors);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await f.submit(async (d) => {
      validar();
      if (destino) {
        const cambios: DestinationUpdate = {};
        if (Number(d.categoria) !== destino.category.id) cambios.categoryId = Number(d.categoria);
        if (optionalText(d.descripcion) !== destino.description) cambios.description = optionalText(d.descripcion);
        if (optionalText(d.observaciones) !== destino.additional_observations) cambios.additionalObservations = optionalText(d.observaciones);
        if (Object.keys(cambios).length === 0) return;
        await conErrores(() => destinationsService.update(destino.id, cambios));
      } else {
        await conErrores(
          () =>
            destinationsService.create({
              nodeId: Number(d.nodoId),
              categoryId: Number(d.categoria),
              description: optionalText(d.descripcion),
              additionalObservations: optionalText(d.observaciones),
            }),
          'nodoId',
        );
      }
    });
    if (ok) {
      toast(editing ? 'Cambios guardados.' : 'Destino registrado. Su estado inicial es «Pendiente».');
      onSaved();
      onClose();
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={f.busy}
      size="xl"
      icon={<Mountain size={20} aria-hidden="true" />}
      title={editing ? 'Editar destino turístico' : 'Nuevo destino turístico'}
      description={destino ? destino.node.name : 'Crea el perfil turístico de un nodo existente. Los campos con * son obligatorios.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={f.busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={f.busy}>
            {editing ? 'Guardar cambios' : 'Registrar destino'}
          </Button>
        </>
      }
    >
      <form id={formId} className="gx-form gx-form--split" noValidate onSubmit={onSubmit}>
        <div className="gx-form__col">
          {f.formError && (
            <p className="gx-alert gx-alert--error" role="alert">
              {f.formError}
            </p>
          )}
          <FormSection title="Información básica y nodo asociado" icon={<Info size={17} aria-hidden="true" />} description="Cada nodo tiene como máximo un perfil turístico, aunque el anterior esté archivado.">
            {editing ? (
              <p className="gx-field__hint">El nodo asociado no se puede cambiar. Su nombre, tipo, municipio y ubicación se editan en el nodo.</p>
            ) : nodos.error ? (
              <p className="gx-alert gx-alert--error" role="alert">
                {nodos.error.message}{' '}
                <button type="button" className="gx-link-btn" onClick={nodos.reload}>
                  Reintentar
                </button>
              </p>
            ) : (
              <Combobox
                label="Nodo asociado"
                required
                value={v.nodoId}
                onChange={(id) => f.set('nodoId', id)}
                options={opciones}
                error={f.errors.nodoId}
                placeholder={nodos.loading ? 'Cargando nodos…' : 'Busca un nodo por nombre o municipio…'}
              />
            )}
            {nodo ? (
              <NodoResumen node={nodo} />
            ) : (
              <p className="gx-field__hint">¿El lugar no existe? Debe registrarse primero como nodo. La sección «Nodos y lugares» todavía no está conectada al backend, así que aquí solo aparecen los nodos reales.</p>
            )}
          </FormSection>
          <FormSection title="Categoría" icon={<Tag size={17} aria-hidden="true" />}>
            <fieldset className="gx-choice" aria-invalid={f.errors.categoria ? true : undefined} aria-describedby={f.errors.categoria ? `${formId}-cat-e` : undefined}>
              <legend className="gx-field__label">
                Categoría principal <span className="gx-req" aria-hidden="true">*</span>
              </legend>
              <div className="gx-choice__grid">
                {categorias.map((c) => (
                  <label key={c.id} className={`gx-choice__opt ${v.categoria === String(c.id) ? 'is-on' : ''}`}>
                    <input type="radio" name="categoria" value={c.id} checked={v.categoria === String(c.id)} onChange={() => f.set('categoria', String(c.id))} className="visually-hidden" />
                    <CategoryIcon code={c.code} size={18} />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
              {f.errors.categoria && (
                <p id={`${formId}-cat-e`} className="gx-field__error">
                  {f.errors.categoria}
                </p>
              )}
            </fieldset>
          </FormSection>
          <FormSection title="Descripción" icon={<FileText size={17} aria-hidden="true" />}>
            <TextAreaField label="Descripción turística" rows={5} maxLength={MAX_TEXTO} value={v.descripcion} onChange={(e) => f.set('descripcion', e.target.value)} error={f.errors.descripcion} hint="Opcional. Vacía se guarda como «sin dato»." />
          </FormSection>
          <FormSection title="Información complementaria">
            <TextAreaField label="Observaciones adicionales" rows={3} maxLength={MAX_TEXTO} value={v.observaciones} onChange={(e) => f.set('observaciones', e.target.value)} error={f.errors.observaciones} hint="Notas: fuentes, temporadas, recomendaciones." />
          </FormSection>
        </div>
        <div className="gx-form__col">
          <FormSection title="Galería" icon={<Images size={17} aria-hidden="true" />} description="Las fotografías pertenecen al nodo y cada cambio se guarda al momento.">
            {destino ? (
              <NodePhotos nodeId={destino.node.id} nombre={destino.node.name} permisos={permisos} onChanged={onSaved} />
            ) : (
              <p className="gx-muted">Registra primero el destino; después podrás gestionar las fotografías del nodo desde «Fotos».</p>
            )}
          </FormSection>
        </div>
      </form>
    </Modal>
  );
}
