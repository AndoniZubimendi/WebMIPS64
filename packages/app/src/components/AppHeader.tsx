import { useI18n } from '../hooks/useI18n';
import { FastForwardIcon, InfinityIcon, OctagonXIcon, PlayIcon, RotateCcwIcon } from './icons';

interface AppHeaderProps {
  disabled: boolean;
  running: boolean;
  stepCount: number;
  onStep: () => void;
  onStepMulti: () => void;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
}

const ACTION_BUTTON_CLASS = 'inline-flex items-center gap-1.5';
const ACTION_LABEL_CLASS = 'max-[560px]:hidden';

export function AppHeader({
  disabled,
  running,
  stepCount,
  onStep,
  onStepMulti,
  onRun,
  onStop,
  onReset,
}: AppHeaderProps) {
  const { t } = useI18n();

  return (
    <header className="appbar flex shrink-0 items-center gap-2 border-b border-line bg-surface px-2.5 py-2 max-[420px]:gap-1 min-[900px]:px-4 min-[900px]:py-2.5 short-landscape:px-2 short-landscape:py-[3px]">
      <div className="brand whitespace-nowrap text-lg font-extrabold tracking-[-0.03em] max-[420px]:text-base short-landscape:text-sm">
        Web<span className="text-brand-text">MIPS64</span>
      </div>
      <div className="toolbar ml-auto flex flex-wrap items-center justify-end gap-1 max-[420px]:gap-0.5">
        <button
          type="button"
          className={`${ACTION_BUTTON_CLASS} text-ink-muted`}
          onClick={onReset}
          disabled={disabled || running}
          aria-label={t('header.reset')}
          title={t('header.resetTitle')}
        >
          <RotateCcwIcon className="shrink-0" />
          <span className={ACTION_LABEL_CLASS}>{t('header.reset')}</span>
        </button>
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          onClick={onStep}
          disabled={disabled || running}
          aria-label={t('header.step')}
          title={t('header.stepTitle')}
          aria-keyshortcuts="F7"
        >
          <PlayIcon className="shrink-0 text-brand-text" />
          <span className={ACTION_LABEL_CLASS}>{t('header.step')}</span>
        </button>
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          onClick={onStepMulti}
          disabled={disabled || running}
          aria-label={t('header.multiStep', { count: stepCount })}
          title={t('header.multiStepTitle', { count: stepCount })}
          aria-keyshortcuts="F8"
        >
          <FastForwardIcon className="shrink-0 text-brand-text" />
          <span className={ACTION_LABEL_CLASS}>{t('header.multiStep', { count: stepCount })}</span>
        </button>
        <button
          type="button"
          className={`${ACTION_BUTTON_CLASS} border-action bg-action text-white hover:border-action-hover hover:bg-action-hover`}
          onClick={onRun}
          disabled={disabled || running}
          aria-label={t('header.run')}
          title={t('header.runTitle')}
          aria-keyshortcuts="F4"
        >
          <InfinityIcon className="shrink-0" />
          <span className={ACTION_LABEL_CLASS}>{t('header.run')}</span>
        </button>
        <button
          type="button"
          className={`${ACTION_BUTTON_CLASS} border-line bg-transparent text-danger hover:bg-surface-muted`}
          onClick={onStop}
          disabled={!running}
          aria-label={t('header.stop')}
          title={t('header.stopTitle')}
          aria-keyshortcuts="F5"
        >
          <OctagonXIcon className="shrink-0" />
          <span className={ACTION_LABEL_CLASS}>{t('header.stop')}</span>
        </button>
      </div>
    </header>
  );
}
