import type { ReactNode } from 'react';
import { SIN_DATO, type TransportOptionDto } from '../../../connections/api';
import { cop, km, minutos } from '../../ui/format';

/**
 * Alternativas de un sentido. null se muestra como «Sin dato»; 0 se muestra como valor
 * (0 km, 0 min, $0), porque es un dato registrado.
 */
export function OpcionesTabla({ titulo, opciones, vacio, acciones }: {
  titulo: ReactNode;
  opciones: readonly TransportOptionDto[];
  vacio?: string;
  acciones?: (o: TransportOptionDto) => ReactNode;
}) {
  return (
    <div className="gx-optable">
      <h4 className="gx-optable__title">{titulo}</h4>
      {opciones.length === 0 ? (
        <p className="gx-muted">{vacio ?? 'Sin alternativas de transporte registradas.'}</p>
      ) : (
        <ul className="gx-optable__list">
          {opciones.map((o) => (
            <li key={o.id} className="gx-optable__item">
              <p className="gx-optable__medio">
                {o.transport_mode.name}
                {acciones && <span className="gx-optable__actions">{acciones(o)}</span>}
              </p>
              <dl className="gx-optable__facts">
                <div>
                  <dt>Distancia</dt>
                  <dd>{km(o.distance_km) ?? SIN_DATO}</dd>
                </div>
                <div>
                  <dt>Tiempo</dt>
                  <dd>{minutos(o.estimated_time_minutes) ?? SIN_DATO}</dd>
                </div>
                <div>
                  <dt>Costo</dt>
                  <dd>{cop(o.estimated_cost_cop) ?? SIN_DATO}</dd>
                </div>
                <div>
                  <dt>Disponibilidad</dt>
                  <dd>{o.availability ?? SIN_DATO}</dd>
                </div>
              </dl>
              {o.conditions && <p className="gx-optable__note">Condiciones: {o.conditions}</p>}
              {o.description && <p className="gx-optable__note">{o.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
