import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../hooks/useI18n';

export function PwaUpdatePrompt() {
  const { t } = useI18n();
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
      <span>{needRefresh ? t('pwa.updateAvailable') : t('pwa.offlineReady')}</span>
      {needRefresh && (
        <button type="button" className="primary" onClick={() => void updateServiceWorker(true)}>
          {t('pwa.update')}
        </button>
      )}
      <button type="button" className="pwa-close" aria-label={t('pwa.close')} onClick={close}>
        ×
      </button>
    </div>
  );
}
