import { Link, Navigate, useParams } from 'react-router';
import { PageLayout } from './PageLayout';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { CompartirDestino, DestinoGallery, ReportarDatoIncorrecto } from '../destinations/DestinoGallery';
import { DestinoFacts } from '../destinations/DestinoFacts';
import { destinationsService, illustrationKey, mapHref, orderedPhotos, positiveInt, uniqueByName, useApiQuery, AVISO_ENLACE_ANTERIOR } from '../destinations/api';
import { destinos as legacyDestinos } from '../../mocks/destinos';

/** Ficha completa /destinos/:id con el id real del destino (GET /tourist-destinations/{id}). */
export function DestinoDetallePage() {
  const { id = '' } = useParams();
  const destinationId = positiveInt(id);
  const query = useApiQuery(destinationId ? `destino-${destinationId}` : null, (signal) =>
    destinationsService.get(destinationId ?? 0, signal),
  );

  const municipios = useApiQuery(destinationId ? 'municipios' : null, (signal) => destinationsService.municipalities(signal));
  if (!destinationId) return <EnlaceAnterior slug={id} />;

  if (query.error) {
    if (query.error.status === 404) return <NoEncontrado />;
    return (
      <PageLayout title="Destino" eyebrow="">
        <DocumentTitle title="Destino" />
        <div className="container qc-prose">
          <p className="qc-alert qc-alert--error" role="alert">
            {query.error.message}
          </p>
          <button type="button" className="btn qc-btn-primary" onClick={query.reload}>
            Reintentar
          </button>{' '}
          <Link className="btn qc-btn-secondary" to="/destinos">
            Volver a destinos
          </Link>
        </div>
      </PageLayout>
    );
  }

  const d = query.data;
  if (!d) {
    return (
      <PageLayout title="Destino" eyebrow="">
        <DocumentTitle title="Destino" />
        <div className="container">
          <p className="qc-page-message" role="status">
            Cargando destino…
          </p>
        </div>
      </PageLayout>
    );
  }

  const nombre = d.node.name;
  const photos = orderedPhotos(d.photos).map((p) => destinationsService.photoUrl(p));
  const shareUrl = `${window.location.origin}/destinos/${d.id}`;

  return (
    <PageLayout title={nombre} eyebrow={d.category.name}>
      <DocumentTitle title={nombre} />
      <div className="container qc-prose">
        <DestinoGallery images={photos} name={nombre} category={illustrationKey(d.category.code)} placeholderLabel="Sin fotografías registradas" />

        <span className={`qc-verify qc-verify--${d.verification_status.code}`} aria-label="Estado de verificación">
          {d.verification_status.name}
        </span>
        <p>{d.description ?? 'Sin descripción registrada.'}</p>

        <DestinoFacts destino={d} municipios={municipios.data} />

        <CompartirDestino title={nombre} url={shareUrl} />
        <ReportarDatoIncorrecto destinoNombre={nombre} />

        <div className="qc-detail-hero">
          <Link className="btn qc-btn-primary" to={mapHref(d)}>
            Ver en el mapa
          </Link>{' '}
          <Link className="btn qc-btn-secondary" to="/destinos">
            Volver
          </Link>
        </div>
      </div>
    </PageLayout>
  );
}

// Objeto estable: <Navigate> vuelve a navegar si su `state` cambia entre renderizados.
const AVISO_STATE = { aviso: AVISO_ENLACE_ANTERIOR };

/**
 * Compatibilidad con los enlaces de texto del catálogo local (/destinos/<texto>), que Análisis
 * y el asistente siguen generando hasta que se integren. Solo abre la ficha si el nombre
 * coincide exactamente (sin distinguir tildes ni mayúsculas) con un único destino real; en
 * otro caso lleva a la búsqueda por nombre con un aviso. Nunca elige por aproximación.
 */
function EnlaceAnterior({ slug }: { slug: string }) {
  const legacy = legacyDestinos.find((d) => d.id === slug);
  const name = legacy?.name ?? '';
  const all = useApiQuery(legacy ? `legado-${slug}` : null, (signal) => destinationsService.listAll(signal));

  if (!legacy) return <NoEncontrado />;
  const search = (
    <Navigate to={`/destinos?q=${encodeURIComponent(name)}`} replace state={AVISO_STATE} />
  );
  if (all.error) return search;
  if (!all.data) {
    return (
      <PageLayout title="Destino" eyebrow="">
        <DocumentTitle title="Destino" />
        <div className="container">
          <p className="qc-page-message" role="status">
            Buscando el destino…
          </p>
        </div>
      </PageLayout>
    );
  }
  const match = uniqueByName(all.data, name);
  return match ? <Navigate to={`/destinos/${match.id}`} replace /> : search;
}

function NoEncontrado() {
  return (
    <PageLayout title="Destino no encontrado" eyebrow="">
      <DocumentTitle title="Destino" />
      <div className="container">
        <p>Este destino no existe o ya no está disponible.</p>
        <Link className="btn qc-btn-primary" to="/destinos">
          Volver a destinos
        </Link>
      </div>
    </PageLayout>
  );
}
