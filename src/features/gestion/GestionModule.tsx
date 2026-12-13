import { useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { Sidebar } from './layout/Sidebar';
import { Topbar } from './layout/Topbar';
import { BASE, seccionActual } from './layout/secciones';
import { ToastProvider } from './ui/Toasts';
import { useGestion } from './data/store';
import { Dashboard } from './sections/Dashboard';
import { MunicipiosSection } from './sections/Municipios';
import { NodosSection } from './sections/Nodos';
import { DestinosSection } from './sections/Destinos';
import { ConexionesSection } from './sections/Conexiones';
import { MediosSection } from './sections/Medios';
import { GaleriaSection } from './sections/Galeria';
import { VerificacionesSection } from './sections/Verificaciones';
import { EmptyState } from './ui/page';

/**
 * Connectivity information management module (/admin/gestion-conectividad/*).
 * Own admin layout: sidebar + topbar + section content. Demo data only.
 */
export default function GestionModule() {
  const { pathname } = useLocation();
  const seccion = seccionActual(pathname);
  const [collapsed, setCollapsed] = useState(false);
  const s = useGestion();
  const pendientes = [...s.conexiones, ...s.destinos].filter((x) => !x.archivadoEn && x.estadoVerificacion === 'pending').length;

  return (
    <ToastProvider>
      <DocumentTitle title={seccion ? `${seccion.title} · Gestión` : 'Gestión'} />
      <div className={`gx-shell ${collapsed ? 'is-collapsed' : ''}`}>
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} pendientes={pendientes} />
        <div className="gx-main">
          <Topbar seccion={seccion} />
          <main id="contenido" className="gx-content" tabIndex={-1}>
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="municipios" element={<MunicipiosSection />} />
              <Route path="nodos" element={<NodosSection />} />
              <Route path="destinos" element={<DestinosSection />} />
              <Route path="conexiones" element={<ConexionesSection />} />
              <Route path="medios" element={<MediosSection />} />
              <Route path="galeria" element={<GaleriaSection />} />
              <Route path="verificaciones" element={<VerificacionesSection />} />
              <Route
                path="*"
                element={<EmptyState title="Esta sección no existe" text="Revisa la dirección o vuelve al panel principal." action={<Link className="gx-btn gx-btn--primary gx-btn--md" to={BASE}>Ir al panel principal</Link>} />}
              />
            </Routes>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
