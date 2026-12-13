import { useMemo } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { decidirAcceso, type Acceso } from './access';

/**
 * Mientras se comprueba la sesión no muestra la pantalla privada. Sin sesión envía a
 * /iniciar-sesion; con la sesión vencida, a /sesion-caducada (ambas recuerdan el destino);
 * sin el rol o el permiso, a /sin-permiso.
 */
export function ProtectedRoute({ children, acceso = {} }: { children: React.ReactNode; acceso?: Acceso }) {
  const { user, estado, error, reintentar } = useAuth();
  const location = useLocation();
  const from = location.pathname + location.search;
  // Estado estable: <Navigate> repite la navegación si recibe un objeto nuevo en cada render.
  const state = useMemo(() => ({ from }), [from]);
  const decision = decidirAcceso(estado, user, acceso);
  // La animación de salida conserva la página anterior con su ubicación antigua: esa copia
  // no debe redirigir, o competiría con la navegación real (incluso en bucle).
  if (decision !== 'permitido' && location.pathname !== window.location.pathname) return null;
  switch (decision) {
    case 'esperar':
      return <div className="qc-page-message" role="status"><p>Comprobando la sesión…</p></div>;
    case 'error':
      return (
        <div className="qc-page-message" role="alert">
          <p>No se pudo comprobar tu sesión. {error}</p>
          <button type="button" className="btn qc-btn-primary" onClick={reintentar}>Reintentar</button>
        </div>
      );
    case 'caducada':
      return <Navigate to="/sesion-caducada" replace state={state} />;
    case 'iniciar_sesion':
      return <Navigate to="/iniciar-sesion" replace state={state} />;
    case 'denegado':
      return <Navigate to="/sin-permiso" replace />;
    case 'permitido':
      return <>{children}</>;
  }
}
