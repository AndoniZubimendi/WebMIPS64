import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!offlineReady && !needRefresh) return null;

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div className="pwa-toast" role="status" aria-live="polite">
      <span>
        {needRefresh
          ? 'Hay una nueva versión de WebMIPS64 disponible.'
          : 'Listo para funcionar offline.'}
      </span>
      {needRefresh && (
        <button type="button" className="primary" onClick={() => void updateServiceWorker(true)}>
          Actualizar
        </button>
      )}
      <button type="button" className="pwa-close" aria-label="Cerrar aviso" onClick={close}>
        ×
      </button>
    </div>
  );
}
