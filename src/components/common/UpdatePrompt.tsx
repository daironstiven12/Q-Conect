import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Controlled service-worker update strategy.
 *
 * registerType 'prompt': a new version is installed in the background and the
 * user explicitly applies it. Nothing reloads under the user's hands.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      // Registration failure must not break the app.
      console.error('Service worker registration failed:', error);
    },
  });

  if (needRefresh) {
    return (
      <div className="qc-update-prompt" role="alert">
        <span>Hay una nueva versión de Q-Conecta disponible.</span>
        <span className="qc-update-prompt__actions">
          <button
            type="button"
            className="btn btn-sm qc-btn-primary"
            onClick={() => void updateServiceWorker(true)}
          >
            Actualizar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-link"
            onClick={() => setNeedRefresh(false)}
          >
            Más tarde
          </button>
        </span>
      </div>
    );
  }

  if (offlineReady) {
    return (
      <div className="qc-update-prompt qc-update-prompt--info" role="status">
        <span>Listo para usar sin conexión.</span>
        <button
          type="button"
          className="btn btn-sm btn-link"
          onClick={() => setOfflineReady(false)}
        >
          Cerrar
        </button>
      </div>
    );
  }

  return null;
}
