import { useId, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Check, Copy, Plus, Trash2, Waypoints } from 'lucide-react';
import {
  allowedDirections,
  connectionsService,
  emptyOptionDraft,
  optionInput,
  repeatedModes,
  validateEnds,
  validateOption,
  type Direction,
  type Directionality,
  type OptionDraft,
  type TransportModeDto,
  type TransportOptionDto,
} from '../../../connections/api';
import { municipalityName } from '../../../destinations/api';
import type { NodeDto } from '../../../territorial-map/api/schemas';
import { DIRECCIONALIDAD_LABEL } from '../../data/catalogs';
import { GestionError } from '../../data/store';
import { Combobox } from '../../ui/Combobox';
import { Modal } from '../../ui/Modal';
import { Button, IconButton } from '../../ui/controls';
import { DetailList } from '../../ui/page';
import { useToast } from '../../ui/Toasts';
import { focusFirstInvalid } from '../../ui/useFormState';
import { conErrores } from '../destinos/shared';
import { OpcionCampos } from './OpcionCampos';
import { OpcionesTabla } from './OpcionesTabla';
import { SENTIDO_CORTO, nodeOptions, useParalelas } from './shared';

type Fila = { key: string; draft: OptionDraft };
let seq = 0;
const nuevaFila = (draft: OptionDraft = emptyOptionDraft()): Fila => ({ key: `o${++seq}`, draft });

const PASOS = ['Origen', 'Destino', 'Direccionalidad', 'Sentidos', 'Alternativas de transporte', 'Revisión'];

/** Paso en que se corrige cada error del formulario. */
function pasoDe(key: string): number {
  if (key === 'origen') return 0;
  if (key === 'destino') return 1;
  if (key === 'direccionalidad') return 2;
  return 4;
}

/**
 * Registra una conexión con sus sentidos en una sola petición (POST /connections, permiso
 * connections.create). Nada se elige por defecto: ni la direccionalidad, ni el regreso, ni
 * las alternativas. El estado de verificación inicial lo asigna el backend (pendiente).
 */
export function ConexionWizard({ nodes, modes, onClose, onSaved }: { nodes: readonly NodeDto[]; modes: readonly TransportModeDto[]; onClose: () => void; onSaved: (id: number) => void }) {
  const toast = useToast();
  const titleId = useId();
  const [paso, setPaso] = useState(0);
  const [alcanzado, setAlcanzado] = useState(0);
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [dir, setDir] = useState<Directionality | ''>('');
  const [conRegreso, setConRegreso] = useState(false);
  const [filas, setFilas] = useState<Record<Direction, Fila[]>>({ FORWARD: [], REVERSE: [] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const paralelas = useParalelas(origen, destino);

  const sentidos: Direction[] = dir === 'UNDIRECTED' && conRegreso ? allowedDirections(dir) : ['FORWARD'];
  const byId = new Map(nodes.map((n) => [String(n.id), n]));
  const nombre = (id: string) => byId.get(id)?.name ?? '—';
  const conMunicipio = (id: string) => {
    const n = byId.get(id);
    return n ? `${n.name} · ${n.node_type.name} · ${municipalityName(n) ?? 'Sin municipio registrado'}` : null;
  };
  const tramo = (s: Direction) => (s === 'FORWARD' ? `${nombre(origen)} → ${nombre(destino)}` : `${nombre(destino)} → ${nombre(origen)}`);

  /** Errores del paso indicado, con las mismas reglas que aplica el backend. */
  function erroresPaso(p: number): Record<string, string> {
    const ends = validateEnds({ originNodeId: origen, destinationNodeId: destino, directionality: dir });
    const e: Record<string, string> = {};
    for (const [k, v] of Object.entries(ends)) if (pasoDe(k) === p) e[k] = v;
    if (p === 4) {
      for (const s of sentidos) {
        filas[s].forEach((f, i) => {
          for (const [k, v] of Object.entries(validateOption(f.draft))) e[`${s}.${i}.${k}`] = v;
        });
        for (const i of repeatedModes(filas[s].map((f) => f.draft))) e[`${s}.${i}.modo`] = 'Este medio ya tiene una alternativa en este sentido.';
      }
    }
    return e;
  }

  function irA(p: number) {
    setFormError('');
    setPaso(p);
    window.setTimeout(() => document.getElementById(`${titleId}-paso`)?.focus(), 0);
  }
  function fallo(e: Record<string, string>, mensaje: string) {
    setErrors(e);
    setFormError(mensaje);
    const first = Object.keys(e)[0];
    if (first) setPaso(pasoDe(first));
    window.setTimeout(focusFirstInvalid, 0);
  }
  function siguiente() {
    const e = erroresPaso(paso);
    if (Object.keys(e).length) return fallo(e, 'Revisa los campos marcados para continuar.');
    setErrors({});
    const next = Math.min(paso + 1, PASOS.length - 1);
    setAlcanzado((a) => Math.max(a, next));
    irA(next);
  }
  async function guardar() {
    const todos = Object.assign({}, ...[0, 1, 2, 4].map(erroresPaso)) as Record<string, string>;
    if (Object.keys(todos).length || !dir) return fallo(todos, 'Revisa los campos marcados.');
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      const creada = await conErrores(() =>
        connectionsService.create({
          originNodeId: Number(origen),
          destinationNodeId: Number(destino),
          directionality: dir,
          directions: sentidos.map((s) => ({ direction: s, options: filas[s].map((f) => optionInput(f.draft)) })),
        }),
      );
      toast('Conexión registrada. Su verificación queda pendiente.');
      onSaved(creada.id);
      onClose();
    } catch (err) {
      if (err instanceof GestionError) {
        setErrors(err.fieldErrors);
        setFormError(err.message);
      } else setFormError('No se pudo registrar la conexión.');
    } finally {
      setBusy(false);
    }
  }

  const editarFila = (s: Direction, key: string, p: Partial<OptionDraft>) => {
    setFilas((x) => ({ ...x, [s]: x[s].map((f) => (f.key === key ? { ...f, draft: { ...f.draft, ...p } } : f)) }));
    setErrors({});
  };
  const errsDe = (s: Direction, i: number) => {
    const prefix = `${s}.${i}.`;
    return Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]));
  };
  const medioNombre = (id: string) => modes.find((m) => String(m.id) === id)?.name;
  const vista = (s: Direction): TransportOptionDto[] =>
    filas[s].map((f, i) => {
      const o = optionInput(f.draft);
      const m = modes.find((x) => x.id === o.transportModeId);
      return {
        id: i,
        transport_mode: { id: o.transportModeId, code: m?.code ?? '', name: m?.name ?? 'Medio sin seleccionar' },
        distance_km: o.distanceKm,
        estimated_time_minutes: o.estimatedTimeMinutes,
        estimated_cost_cop: o.estimatedCostCop,
        availability: o.availability,
        conditions: o.conditions,
        description: o.description,
      };
    });

  const cuerpo = [
    <div key="o" className="gx-wizard__pane">
      <p className="gx-wizard__help">Elige el nodo donde comienza la conexión. Cada nodo muestra su tipo y su municipio; la conexión no se crea por pertenecer al mismo municipio.</p>
      <Combobox label="Nodo de origen" required value={origen} onChange={(v) => { setOrigen(v); setErrors({}); }} options={nodeOptions(nodes)} error={errors.origen} placeholder="Busca por nombre, tipo o municipio…" />
    </div>,
    <div key="d" className="gx-wizard__pane">
      <p className="gx-wizard__help">
        Elige el nodo de llegada desde <strong>{nombre(origen)}</strong>. Debe ser distinto del origen.
      </p>
      <Combobox label="Nodo de destino" required value={destino} onChange={(v) => { setDestino(v); setErrors({}); }} options={nodeOptions(nodes, origen)} error={errors.destino} placeholder="Busca por nombre, tipo o municipio…" />
      {paralelas !== null && paralelas > 0 && (
        <p className="gx-alert gx-alert--info">
          Ya {paralelas === 1 ? 'existe 1 conexión' : `existen ${paralelas} conexiones`} entre estos nodos. El backend admite conexiones paralelas (por ejemplo, recorridos distintos); revisa que no sea la misma.
        </p>
      )}
    </div>,
    <fieldset key="t" className="gx-wizard__pane gx-choice" aria-invalid={errors.direccionalidad ? true : undefined}>
      <legend className="gx-field__label">
        Direccionalidad <span className="gx-req" aria-hidden="true">*</span>
      </legend>
      <div className="gx-choice__grid gx-choice__grid--2">
        {(['UNDIRECTED', 'DIRECTED'] as Directionality[]).map((d) => (
          <label key={d} className={`gx-choice__opt gx-choice__opt--big ${dir === d ? 'is-on' : ''}`}>
            <input type="radio" name="dir" checked={dir === d} onChange={() => { setDir(d); setErrors({}); }} className="visually-hidden" />
            {d === 'DIRECTED' ? <ArrowRight size={22} aria-hidden="true" /> : <ArrowLeftRight size={22} aria-hidden="true" />}
            <span className="gx-choice__title">{DIRECCIONALIDAD_LABEL[d]}</span>
            <span className="gx-choice__desc">
              {d === 'DIRECTED' ? `Solo se recorre de ${nombre(origen)} a ${nombre(destino)} (sentido de ida).` : 'Se recorre en ambos sentidos con una sola conexión; el regreso no se registra como otra conexión.'}
            </span>
          </label>
        ))}
      </div>
      {errors.direccionalidad && <p className="gx-field__error">{errors.direccionalidad}</p>}
    </fieldset>,
    <div key="s" className="gx-wizard__pane">
      <p className="gx-wizard__help">Cada sentido agrupa sus propias alternativas de transporte.</p>
      <ul className="gx-sense-list">
        <li className="gx-sense is-on">
          <Check size={18} aria-hidden="true" />
          <div>
            <p className="gx-sense__title">Ida (origen → destino)</p>
            <p className="gx-sense__desc">{tramo('FORWARD')} · obligatorio</p>
          </div>
        </li>
        {dir === 'UNDIRECTED' ? (
          <li className={`gx-sense ${conRegreso ? 'is-on' : ''}`}>
            <input id={`${titleId}-rev`} type="checkbox" checked={conRegreso} onChange={(e) => setConRegreso(e.target.checked)} className="gx-check" />
            <label htmlFor={`${titleId}-rev`}>
              <span className="gx-sense__title">Regreso (destino → origen)</span>
              <span className="gx-sense__desc">{tramo('REVERSE')} · opcional; también puedes agregarlo después</span>
            </label>
          </li>
        ) : (
          <li className="gx-sense is-disabled">
            <span className="gx-sense__x" aria-hidden="true">
              —
            </span>
            <div>
              <p className="gx-sense__title">Sentido de regreso no disponible</p>
              <p className="gx-sense__desc">Una conexión dirigida solo tiene sentido de ida.</p>
            </div>
          </li>
        )}
      </ul>
    </div>,
    <div key="op" className="gx-wizard__pane">
      <p className="gx-wizard__help">Distancia, tiempo y costo pertenecen a cada alternativa de cada sentido. Deja en blanco lo que no se conozca: se guardará como «sin dato». Un sentido puede quedar sin alternativas y completarse después.</p>
      {sentidos.map((s) => (
        <section key={s} className="gx-opts" aria-labelledby={`${titleId}-${s}`}>
          <header className="gx-opts__head">
            <h3 id={`${titleId}-${s}`} className="gx-opts__title">
              {SENTIDO_CORTO[s]}
              <span className="gx-muted"> · {tramo(s)}</span>
            </h3>
            {s === 'REVERSE' && filas.FORWARD.length > 0 && (
              <Button size="sm" variant="ghost" icon={<Copy size={15} aria-hidden="true" />} onClick={() => setFilas((x) => ({ ...x, REVERSE: x.FORWARD.map((f) => nuevaFila({ ...f.draft })) }))}>
                Copiar alternativas de ida
              </Button>
            )}
          </header>
          {s === 'REVERSE' && filas.REVERSE.length > 0 && <p className="gx-field__hint">Si copiaste las de ida, revisa cada valor: el regreso puede tener otra distancia, tiempo o costo.</p>}
          {filas[s].length === 0 && <p className="gx-muted">Sin alternativas en este sentido.</p>}
          {filas[s].map((f, i) => (
            <fieldset key={f.key} className="gx-opt">
              <legend className="gx-opt__legend">
                Alternativa {i + 1}
                {f.draft.transportModeId && <span className="gx-muted"> · {medioNombre(f.draft.transportModeId)}</span>}
              </legend>
              <IconButton label={`Quitar alternativa ${i + 1} del sentido ${SENTIDO_CORTO[s].toLowerCase()}`} tone="danger" className="gx-opt__remove" onClick={() => setFilas((x) => ({ ...x, [s]: x[s].filter((y) => y.key !== f.key) }))}>
                <Trash2 size={16} aria-hidden="true" />
              </IconButton>
              <OpcionCampos
                draft={f.draft}
                onChange={(p) => editarFila(s, f.key, p)}
                errors={errsDe(s, i)}
                modes={modes}
                takenModeIds={filas[s].filter((y) => y.key !== f.key).map((y) => y.draft.transportModeId).filter(Boolean)}
              />
            </fieldset>
          ))}
          <Button size="sm" variant="secondary" icon={<Plus size={15} aria-hidden="true" />} disabled={filas[s].length >= modes.filter((m) => m.is_active).length} onClick={() => setFilas((x) => ({ ...x, [s]: [...x[s], nuevaFila()] }))}>
            Añadir alternativa de transporte
          </Button>
        </section>
      ))}
    </div>,
    <div key="r" className="gx-wizard__pane">
      <div className="gx-review">
        <p className="gx-review__route">
          <span>{nombre(origen)}</span>
          <span className="gx-review__arrow" aria-label={dir === 'UNDIRECTED' ? 'en ambos sentidos con' : 'hacia'}>
            {dir === 'UNDIRECTED' ? '↔' : '→'}
          </span>
          <span>{nombre(destino)}</span>
        </p>
        <DetailList
          items={[
            ['Origen', conMunicipio(origen)],
            ['Destino', conMunicipio(destino)],
            ['Direccionalidad', dir ? DIRECCIONALIDAD_LABEL[dir] : null],
            ['Sentidos', sentidos.map((s) => SENTIDO_CORTO[s]).join(' y ')],
            ['Estado de verificación', 'Pendiente (lo asigna el servidor al registrar)'],
          ]}
        />
        {sentidos.map((s) => (
          <OpcionesTabla key={s} titulo={`${SENTIDO_CORTO[s]} · ${tramo(s)}`} opciones={vista(s)} vacio="Sin alternativas: podrás agregarlas desde el detalle." />
        ))}
      </div>
    </div>,
  ];

  const ultimo = paso === PASOS.length - 1;
  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      size="xl"
      icon={<Waypoints size={20} aria-hidden="true" />}
      title="Nueva conexión"
      description={`Paso ${paso + 1} de ${PASOS.length}: ${PASOS[paso]}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <span className="gx-foot-spacer" />
          {paso > 0 && (
            <Button variant="secondary" onClick={() => irA(paso - 1)} disabled={busy}>
              Anterior
            </Button>
          )}
          {ultimo ? (
            <Button variant="primary" onClick={() => void guardar()} loading={busy} icon={<Check size={16} aria-hidden="true" />}>
              Registrar conexión
            </Button>
          ) : (
            <Button variant="primary" onClick={siguiente}>
              Siguiente
            </Button>
          )}
        </>
      }
    >
      <div className="gx-wizard">
        <ol className="gx-steps" aria-label="Pasos">
          {PASOS.map((p, i) => (
            <li key={p} className={`gx-steps__item ${i === paso ? 'is-current' : ''} ${i < paso || (i <= alcanzado && i !== paso) ? 'is-done' : ''}`}>
              <button type="button" className="gx-steps__btn" disabled={i > alcanzado || busy} onClick={() => irA(i)} aria-current={i === paso ? 'step' : undefined}>
                <span className="gx-steps__num" aria-hidden="true">
                  {i < paso ? <Check size={13} /> : i + 1}
                </span>
                <span className="gx-steps__label">{p}</span>
              </button>
            </li>
          ))}
        </ol>
        <h3 id={`${titleId}-paso`} className="gx-wizard__title" tabIndex={-1}>
          {PASOS[paso]}
        </h3>
        {formError && (
          <p className="gx-alert gx-alert--error" role="alert">
            {formError}
          </p>
        )}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (ultimo) void guardar();
            else siguiente();
          }}
        >
          {cuerpo[paso]}
        </form>
      </div>
    </Modal>
  );
}
