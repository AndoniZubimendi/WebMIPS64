import type { SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../hooks/useI18n';
import { currentPc } from '../lib/currentCycle';
import { pcHex } from '../lib/ui';

interface StatusBarProps {
  snapshot: SnapshotView | null;
  status: string;
  fullscreenAvailable: boolean;
  fullscreenActive: boolean;
  onFocusTerminal: () => void;
  onToggleFullscreen: () => void;
}

export function StatusBar({
  snapshot,
  status,
  fullscreenAvailable,
  fullscreenActive,
  onFocusTerminal,
  onToggleFullscreen,
}: StatusBarProps) {
  const { t } = useI18n();

  return (
    <div className="statusline">
      <span
        className={`status-pill ${snapshot?.status ?? 'idle'}`}
        role="status"
        aria-live="polite"
      >
        {status}
      </span>
      <span>{t('status.cycles', { count: snapshot?.cycles ?? 0 })}</span>
      <span>{t('status.instructions', { count: snapshot?.instructions ?? 0 })}</span>
      <span className="mono">{pcHex(currentPc(snapshot))}</span>
      {snapshot?.status === 'waiting_input' && (
        <button type="button" className="link" onClick={onFocusTerminal}>
          {t('status.goToTerminal')}
        </button>
      )}
      {fullscreenAvailable && (
        <button
          type="button"
          className="icon-button status-fullscreen"
          onClick={onToggleFullscreen}
          aria-label={fullscreenActive ? t('status.exitFullscreen') : t('status.fullscreen')}
          aria-pressed={fullscreenActive}
          title={fullscreenActive ? t('status.exitFullscreen') : t('status.fullscreen')}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {fullscreenActive ? (
              <path d="M9 3v4a2 2 0 0 1-2 2H3M15 3v4a2 2 0 0 0 2 2h4M9 21v-4a2 2 0 0 0-2-2H3M15 21v-4a2 2 0 0 1 2-2h4" />
            ) : (
              <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
            )}
          </svg>
        </button>
      )}
    </div>
  );
}
