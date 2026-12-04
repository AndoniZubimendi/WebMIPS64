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
    <div
      className="pwa-toast fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-[90] flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs text-ink shadow-[0_10px_30px_rgba(0,0,0,0.25)]"
      role="status"
      aria-live="polite"
    >
      <span className="min-w-0 flex-1">
        {needRefresh ? t('pwa.updateAvailable') : t('pwa.offlineReady')}
      </span>
      {needRefresh && (
        <button type="button" className="primary" onClick={() => void updateServiceWorker(true)}>
          {t('pwa.update')}
        </button>
      )}
      <button
        type="button"
        className="pwa-close h-[30px] min-h-[30px] w-[30px] border-0 bg-transparent p-0 text-lg leading-none text-ink-muted"
        aria-label={t('pwa.close')}
        onClick={close}
      >
        ×
      </button>
    </div>
  );
}
