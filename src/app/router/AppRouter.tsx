import { Navigate, Route, Routes, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Layout } from '../../components/layout/Layout';
import { HomePage } from '../../features/home/HomePage';
import { NotFoundPage } from '../../components/common/NotFoundPage';
import { GuiaComponentes } from '../../components/common/GuiaComponentes';
import { OfflinePage } from '../../components/common/OfflinePage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ScrollToTop } from './ScrollToTop';
import { CreditosPage } from '../../features/pages/CreditosPage';
import { IniciarSesionPage } from '../../features/auth/pages/IniciarSesionPage';
import { RegistroPage } from '../../features/auth/pages/RegistroPage';
import { OlvideContrasenaPage } from '../../features/auth/pages/OlvideContrasenaPage';
import { RestablecerContrasenaPage } from '../../features/auth/pages/RestablecerContrasenaPage';
import { VerificarCorreoPage } from '../../features/auth/pages/VerificarCorreoPage';
import { PerfilPage } from '../../features/auth/pages/PerfilPage';
import { ProtectedRoute } from '../../features/auth/ProtectedRoute';
import { ACCESOS } from '../../features/auth/access';
import { SuperadminUsuariosPage } from '../../features/admin/SuperadminUsuariosPage';
import { SuperadminResumenPage } from '../../features/admin/SuperadminResumenPage';
import { SuperadminRolesPage } from '../../features/admin/SuperadminRolesPage';
import { SuperadminCatalogosPage } from '../../features/admin/SuperadminCatalogosPage';
import { SuperadminAuditoriaPage } from '../../features/admin/SuperadminAuditoriaPage';
import { SinPermisoPage } from '../../components/common/SinPermisoPage';
import { AnalisisPage } from '../../features/analysis/AnalisisPage';
import { SesionCaducadaPage } from '../../features/auth/pages/SesionCaducadaPage';
import { lazy, Suspense } from 'react';

// lazy-loaded pages (code splitting)
const DestinosPage = lazy(() =>
  import('../../features/pages/DestinosPage').then((m) => ({ default: m.DestinosPage })),
);
const MapaTuristicoPage = lazy(() =>
  import('../../features/pages/MapaTuristicoPage').then((m) => ({ default: m.MapaTuristicoPage })),
);
const RutasPage = lazy(() =>
  import('../../features/pages/RutasPage').then((m) => ({ default: m.RutasPage })),
);
const GestionModule = lazy(() => import('../../features/gestion/GestionModule'));
const DestinoDetallePage = lazy(() =>
  import('../../features/pages/DestinoDetallePage').then((m) => ({
    default: m.DestinoDetallePage,
  })),
);

/** Route map + page transitions. Only real screens. */
export function AppRouter() {
  const location = useLocation();
  const reduced = usePrefersReducedMotion();

  const routes = (
    <Routes location={location}>
      <Route path="/" element={<HomePage />} />
      <Route path="/inicio" element={<Navigate to="/" replace />} />
      <Route path="/inico" element={<Navigate to="/" replace />} />
      <Route path="/destinos" element={<DestinosPage />} />
      <Route path="/destinos/:id" element={<DestinoDetallePage />} />
      <Route path="/mapa-turistico" element={<MapaTuristicoPage />} />
      <Route path="/rutas" element={<RutasPage />} />
      <Route path="/iniciar-sesion" element={<IniciarSesionPage />} />
      <Route path="/registro" element={<RegistroPage />} />
      <Route path="/olvide-contrasena" element={<OlvideContrasenaPage />} />
      <Route path="/reset-password" element={<RestablecerContrasenaPage />} />
      <Route path="/restablecer-contrasena" element={<Navigate to="/reset-password" replace />} />
      <Route path="/verify-email" element={<VerificarCorreoPage />} />
      <Route path="/verificar-correo" element={<Navigate to="/verify-email" replace />} />
      <Route path="/perfil" element={<ProtectedRoute><PerfilPage /></ProtectedRoute>} />
      <Route path="/sin-permiso" element={<SinPermisoPage />} />
      <Route path="/analisis" element={<ProtectedRoute><AnalisisPage /></ProtectedRoute>} />
      <Route path="/sesion-caducada" element={<SesionCaducadaPage />} />
      {/* Interfaz oficial del gestor de conectividad. */}
      <Route path="/admin/gestion-conectividad/*" element={<ProtectedRoute acceso={ACCESOS.gestionConectividad}><GestionModule /></ProtectedRoute>} />
      {/* Panel anterior retirado: sus rutas redirigen a su equivalente en la gestión oficial. */}
      <Route path="/panel" element={<Navigate to="/admin/gestion-conectividad" replace />} />
      <Route path="/panel/admin" element={<Navigate to="/admin/gestion-conectividad" replace />} />
      <Route path="/panel/gestor" element={<Navigate to="/admin/gestion-conectividad" replace />} />
      <Route path="/panel/gestor/destinos" element={<Navigate to="/admin/gestion-conectividad/destinos" replace />} />
      <Route path="/panel/gestor/conexiones" element={<Navigate to="/admin/gestion-conectividad/conexiones" replace />} />
      <Route path="/panel/gestor/verificaciones" element={<Navigate to="/admin/gestion-conectividad/verificaciones" replace />} />
      {/* Fuentes de información no tiene pantalla en la gestión oficial (etapa posterior). */}
      <Route path="/panel/gestor/fuentes" element={<Navigate to="/admin/gestion-conectividad" replace />} />
      <Route path="/panel/gestor/*" element={<Navigate to="/admin/gestion-conectividad" replace />} />
      <Route path="/panel/superadmin" element={<ProtectedRoute acceso={ACCESOS.usuarios}><SuperadminResumenPage /></ProtectedRoute>} />
      <Route path="/panel/superadmin/usuarios" element={<ProtectedRoute acceso={ACCESOS.usuarios}><SuperadminUsuariosPage /></ProtectedRoute>} />
      <Route path="/panel/superadmin/roles" element={<ProtectedRoute acceso={ACCESOS.roles}><SuperadminRolesPage /></ProtectedRoute>} />
      <Route path="/panel/superadmin/permisos" element={<ProtectedRoute acceso={ACCESOS.permisos}><SuperadminRolesPage /></ProtectedRoute>} />
      <Route path="/panel/superadmin/catalogos" element={<ProtectedRoute acceso={ACCESOS.catalogos}><SuperadminCatalogosPage /></ProtectedRoute>} />
      <Route path="/panel/superadmin/auditoria" element={<ProtectedRoute acceso={ACCESOS.auditoria}><SuperadminAuditoriaPage /></ProtectedRoute>} />
      <Route path="/creditos" element={<CreditosPage />} />
      <Route path="/offline" element={<OfflinePage />} />
      {import.meta.env.DEV && <Route path="/guia-componentes" element={<GuiaComponentes />} />}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );

  return (
    <Layout>
      <ScrollToTop />
      <Suspense
        fallback={
          <div className="qc-page-message" role="status">
            <p>Cargando…</p>
          </div>
        }
      >
        {reduced ? (
          routes
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              // the management module animates its own sections: keep it mounted across them
              key={location.pathname.startsWith('/admin/gestion-conectividad') ? '/admin/gestion-conectividad' : location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              {routes}
            </motion.div>
          </AnimatePresence>
        )}
      </Suspense>
    </Layout>
  );
}
