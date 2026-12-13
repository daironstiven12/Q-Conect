import { useOnlineStatus } from '../../hooks/useOnlineStatus';

/**
 * Offline fallback message. When there is no connection, tell the user that
 * only previously visited content is available. No claim of offline sync.
 */
export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="qc-offline-banner" role="status" aria-live="polite">
      <span className="qc-offline-banner__dot" aria-hidden="true" />
      <span>
        Sin conexión. Mostrando contenido disponible sin conexión; la información puede no estar
        actualizada.
      </span>
    </div>
  );
}
