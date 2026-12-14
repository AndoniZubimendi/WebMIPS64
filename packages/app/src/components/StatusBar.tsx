import type { Config } from '@webmips64/core';
import type { SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../hooks/useI18n';
import { currentPc } from '../lib/currentCycle';
import { pcHex } from '../lib/ui';
import { ICON_BUTTON_CLASS } from '../lib/uiStyles';
import { OptimizationControls } from './OptimizationControls';

interface StatusBarProps {
  snapshot: SnapshotView | null;
  status: string;
  config: Config;
  disabled: boolean;
  fullscreenAvailable: boolean;
  fullscreenActive: boolean;
  onChangeConfig: (config: Config) => void;
  onFocusTerminal: () => void;
  onToggleFullscreen: () => void;
}

const STATUS_TONES: Record<string, string> = {
  halted: 'bg-danger-bg text-danger-fg',
  waiting_input: 'bg-warning-bg text-warning-fg',
  ok: 'bg-ok-bg text-ok-fg',
};

export function StatusBar({
  snapshot,
  status,
  config,
  disabled,
  fullscreenAvailable,
  fullscreenActive,
  onChangeConfig,
  onFocusTerminal,
  onToggleFullscreen,
}: StatusBarProps) {
  const { t } = useI18n();
  const statusTone = STATUS_TONES[snapshot?.status ?? ''] ?? '';

  return (
    <div className="statusline flex shrink-0 items-center gap-2.5 overflow-hidden whitespace-nowrap border-b border-line bg-canvas px-2.5 py-1.5 text-xs text-ink-muted min-[900px]:px-4 short-landscape:gap-1.5 short-landscape:px-2 short-landscape:py-0.5 short-landscape:text-[10px]">
      <span
        className={`status-pill max-w-[42vw] truncate rounded-full bg-surface-muted px-[9px] py-0.5 font-bold text-ink short-landscape:px-1.5 short-landscape:py-px ${statusTone}`}
        role="status"
        aria-live="polite"
      >
        {status}
      </span>
      <span>{t('status.cycles', { count: snapshot?.cycles ?? 0 })}</span>
      <span className="max-[420px]:hidden short-landscape:hidden">
        {t('status.instructions', { count: snapshot?.instructions ?? 0 })}
      </span>
      <span className="mono font-mono short-landscape:hidden">{pcHex(currentPc(snapshot))}</span>
      <div className="ml-auto flex min-w-0 shrink-0 items-center gap-2 short-landscape:gap-1">
        <OptimizationControls config={config} disabled={disabled} onChange={onChangeConfig} />
        {snapshot?.status === 'waiting_input' && (
          <button type="button" className="link" onClick={onFocusTerminal}>
            {t('status.goToTerminal')}
          </button>
        )}
        {fullscreenAvailable && (
          <button
            type="button"
            className={`${ICON_BUTTON_CLASS} status-fullscreen`}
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
    </div>
  );
}
