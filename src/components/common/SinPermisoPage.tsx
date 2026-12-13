import { Link } from 'react-router';
import { PageLayout } from '../../features/pages/PageLayout';
import { DocumentTitle } from './DocumentTitle';

export function SinPermisoPage() {
  return (
    <PageLayout title="Sin permiso" eyebrow="403">
      <DocumentTitle title="Sin permiso" />
      <div className="container qc-page-message">
        <h2>No tienes acceso a esta página</h2>
        <p>Tu rol no permite ver este contenido.</p>
        <Link className="btn qc-btn-primary" to="/">Volver al inicio</Link>
      </div>
    </PageLayout>
  );
}
