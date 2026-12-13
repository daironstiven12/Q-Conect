import { Link } from 'react-router';

/** Basic offline fallback page. */
export function OfflinePage() {
  return (
    <section className="qc-page-message" aria-labelledby="offline-title">
      <p className="qc-eyebrow">Sin conexión</p>
      <h1 id="offline-title">No hay conexión a internet</h1>
      <p>
        Puedes volver al inicio si ya visitaste Q-Conecta antes; el contenido disponible sin
        conexión se mostrará automáticamente.
      </p>
      <Link className="btn qc-btn-primary" to="/">
        Volver al inicio
      </Link>
    </section>
  );
}
