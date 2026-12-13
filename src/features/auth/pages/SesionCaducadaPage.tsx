import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { PageLayout } from '../../pages/PageLayout';
import { DocumentTitle } from '../../../components/common/DocumentTitle';
import { useAuth } from '../AuthProvider';
import { rutaInternaSegura } from '../redirect';

export function SesionCaducadaPage() {
  const { confirmarAvisoExpiracion } = useAuth();
  const location = useLocation();
  const from = rutaInternaSegura((location.state as { from?: unknown } | null)?.from);
  // Notice shown: the next visit to a protected page goes to the login page as usual (no redirect loop).
  useEffect(() => { confirmarAvisoExpiracion(); }, [confirmarAvisoExpiracion]);
  return (
    <PageLayout title="Tu sesión caducó">
      <DocumentTitle title="Tu sesión caducó" />
      <div className="container qc-page-message" role="status">
        <h2>Tu sesión caducó</h2>
        <p>Tu sesión venció o dejó de ser válida. Por seguridad, el acceso dura un tiempo limitado (30 minutos de forma predeterminada). Inicia sesión nuevamente para continuar.</p>
        {from && <p>Después de iniciar sesión volverás a la página que intentabas abrir.</p>}
        <Link className="btn qc-btn-primary" to="/iniciar-sesion" state={from ? { from } : undefined}>Volver a iniciar sesión</Link>
      </div>
    </PageLayout>
  );
}
