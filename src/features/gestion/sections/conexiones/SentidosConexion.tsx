import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  allowedDirections,
  canAddReverse,
  connectionsService,
  directionEnds,
  findDirection,
  type ConnectionDetailDto,
  type Direction,
  type TransportModeDto,
  type TransportOptionDto,
} from '../../../connections/api';
import { ConfirmDialog, type ConfirmRequest } from '../../ui/Confirm';
import { Button, IconButton } from '../../ui/controls';
import { useToast } from '../../ui/Toasts';
import { conErrores } from '../destinos/shared';
import { OpcionesTabla } from './OpcionesTabla';
import { OpcionForm } from './OpcionForm';
import { SENTIDO_CORTO, type PermisosConexiones } from './shared';

/**
 * Sentidos de la conexión y sus alternativas, cada uno con su recorrido explícito. Con
 * connections.update cada cambio se guarda al momento en su propio endpoint. Eliminar el
 * regreso o una alternativa es definitivo en el backend (esas tablas no se archivan).
 */
export function SentidosConexion({ conexion, modes, permisos, onChanged }: {
  conexion: ConnectionDetailDto;
  modes: readonly TransportModeDto[];
  permisos: PermisosConexiones;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [form, setForm] = useState<{ sentido: Direction; opcion?: TransportOptionDto } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function quitarOpcion(sentido: Direction, o: TransportOptionDto) {
    setConfirm({
      title: `Eliminar la alternativa ${o.transport_mode.name}`,
      message: (
        <>
          <p>
            Se eliminará la alternativa <strong>{o.transport_mode.name}</strong> del sentido {SENTIDO_CORTO[sentido].toLowerCase()}, con su distancia, tiempo y costo.
          </p>
          <p className="gx-muted">El backend la elimina definitivamente; sus valores anteriores quedan en la auditoría.</p>
        </>
      ),
      confirmLabel: 'Eliminar',
      danger: true,
      action: () => conErrores(() => connectionsService.removeOption(conexion.id, sentido, o.id)),
      onDone: () => {
        toast('Alternativa eliminada.');
        onChanged();
      },
    });
  }

  function quitarRegreso() {
    const n = findDirection(conexion, 'REVERSE')?.transport_options.length ?? 0;
    setConfirm({
      title: 'Eliminar el sentido de regreso',
      message: (
        <>
          <p>
            Se eliminará el sentido de regreso ({conexion.destination_node.name} → {conexion.origin_node.name})
            {n > 0 ? ` y sus ${n === 1 ? 'alternativa' : `${n} alternativas`}` : ''}. La conexión seguirá siendo no dirigida.
          </p>
          <p className="gx-muted">Es definitivo en el backend; los valores anteriores quedan en la auditoría.</p>
        </>
      ),
      confirmLabel: 'Eliminar sentido',
      danger: true,
      action: () => conErrores(() => connectionsService.removeDirection(conexion.id, 'REVERSE')),
      onDone: () => {
        toast('Sentido de regreso eliminado.');
        onChanged();
      },
    });
  }

  async function agregarRegreso() {
    setBusy(true);
    setError('');
    try {
      await conErrores(() => connectionsService.addDirection(conexion.id, { direction: 'REVERSE', options: [] }));
      toast('Sentido de regreso agregado. Ahora puedes registrar sus alternativas.');
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo agregar el sentido.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gx-senses-panel" aria-label="Sentidos y alternativas de transporte">
      {error && (
        <p className="gx-alert gx-alert--error" role="alert">
          {error}
        </p>
      )}
      {allowedDirections(conexion.directionality).map((sentido) => {
        const d = findDirection(conexion, sentido);
        const { from, to } = directionEnds(conexion, sentido);
        const titulo = (
          <>
            {SENTIDO_CORTO[sentido]}
            <span className="gx-muted">
              {' '}
              · {from.name} → {to.name}
            </span>
          </>
        );
        if (!d) {
          return (
            <div key={sentido} className="gx-optable">
              <h4 className="gx-optable__title">{titulo}</h4>
              <p className="gx-muted">Sin sentido de regreso registrado. La conexión es no dirigida, pero aún no tiene alternativas para el regreso.</p>
              {permisos.editar && canAddReverse(conexion) && (
                <Button size="sm" variant="secondary" icon={<Plus size={15} aria-hidden="true" />} loading={busy} onClick={() => void agregarRegreso()}>
                  Agregar sentido de regreso
                </Button>
              )}
            </div>
          );
        }
        // Quedan medios activos que este sentido aún no usa (uno por medio, según el backend).
        const libres = modes.filter((m) => m.is_active && !d.transport_options.some((o) => o.transport_mode.id === m.id)).length;
        return (
          <div key={sentido}>
            <OpcionesTabla
              titulo={titulo}
              opciones={d.transport_options}
              acciones={
                permisos.editar
                  ? (o) => (
                      <>
                        <IconButton label={`Editar alternativa ${o.transport_mode.name} del sentido ${SENTIDO_CORTO[sentido].toLowerCase()}`} onClick={() => setForm({ sentido, opcion: o })}>
                          <Pencil size={15} aria-hidden="true" />
                        </IconButton>
                        <IconButton label={`Eliminar alternativa ${o.transport_mode.name} del sentido ${SENTIDO_CORTO[sentido].toLowerCase()}`} tone="danger" onClick={() => quitarOpcion(sentido, o)}>
                          <Trash2 size={15} aria-hidden="true" />
                        </IconButton>
                      </>
                    )
                  : undefined
              }
            />
            {permisos.editar && (
              <div className="gx-senses-panel__actions">
                <Button size="sm" variant="secondary" icon={<Plus size={15} aria-hidden="true" />} disabled={libres === 0} onClick={() => setForm({ sentido })}>
                  Añadir alternativa al {SENTIDO_CORTO[sentido].toLowerCase()}
                </Button>
                {sentido === 'REVERSE' && (
                  <Button size="sm" variant="ghost" icon={<Trash2 size={15} aria-hidden="true" />} onClick={quitarRegreso}>
                    Eliminar sentido de regreso
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {conexion.directionality === 'DIRECTED' && <p className="gx-muted">Conexión dirigida: solo tiene sentido de ida. Para registrar el regreso, cámbiala a no dirigida.</p>}
      {form && <OpcionForm conexion={conexion} sentido={form.sentido} opcion={form.opcion} modes={modes} onClose={() => setForm(null)} onSaved={onChanged} />}
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </section>
  );
}
