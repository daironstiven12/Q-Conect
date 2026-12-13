import type { MunicipalityDto, TouristDestinationDto } from '../territorial-map/api/schemas.ts';
import { NO_DATA, coordinatesText, departmentName, municipalityName, textOrNoData } from './api';

/**
 * Ficha técnica del destino y de su nodo; cada dato nulo se muestra como no registrado.
 * El departamento sale del catálogo de municipios; sin él (aún cargando o con error) se omite.
 */
export function DestinoFacts({ destino, municipios }: { destino: TouristDestinationDto; municipios?: readonly MunicipalityDto[] }) {
  const { node } = destino;
  const coords = coordinatesText(destino);
  return (
    <dl className="qc-detail-facts">
      <dt>Tipo de nodo</dt>
      <dd>{node.node_type.name}</dd>
      <dt>Categoría</dt>
      <dd>{destino.category.name}</dd>
      <dt>Municipio</dt>
      <dd>{municipalityName(node) ?? NO_DATA}</dd>
      {municipios && (
        <>
          <dt>Departamento</dt>
          <dd>{departmentName(node, municipios) ?? NO_DATA}</dd>
        </>
      )}
      <dt>Referencia de ubicación</dt>
      <dd>{textOrNoData(node.location_reference)}</dd>
      <dt>Coordenadas</dt>
      <dd>{coords ?? 'Sin coordenadas registradas'}</dd>
      {node.altitude !== null && (
        <>
          <dt>Altitud</dt>
          <dd>{node.altitude} m</dd>
        </>
      )}
      <dt>Observaciones</dt>
      <dd>{textOrNoData(destino.additional_observations)}</dd>
      <dt>Estado de verificación</dt>
      <dd>{destino.verification_status.name}</dd>
    </dl>
  );
}
