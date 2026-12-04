import { useI18n } from '../hooks/useI18n';

interface AppHeaderProps {
  disabled: boolean;
  running: boolean;
  stepCount: number;
  onStep: () => void;
  onStepMulti: () => void;
  onRun: () => void;
  onStop: () => void;
}

export function AppHeader({
  disabled,
  running,
  stepCount,
  onStep,
  onStepMulti,
  onRun,
  onStop,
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
          onClick={onStep}
          disabled={disabled || running}
          title={t('header.stepTitle')}
          aria-keyshortcuts="F7"
        >
          {t('header.step')}
        </button>
        <button
          type="button"
          onClick={onStepMulti}
          disabled={disabled || running}
          title={t('header.multiStepTitle')}
          aria-keyshortcuts="F8"
        >
          +{stepCount}
        </button>
        <button
          type="button"
          className="border-action bg-action text-white hover:border-action-hover hover:bg-action-hover"
          onClick={onRun}
          disabled={disabled || running}
          title={t('header.runTitle')}
          aria-keyshortcuts="F4"
        >
          {t('header.run')}
        </button>
        <button
          type="button"
          className="border-line bg-transparent text-danger hover:bg-surface-muted"
          onClick={onStop}
          disabled={!running}
          title={t('header.stopTitle')}
          aria-keyshortcuts="F5"
        >
          {t('header.stop')}
        </button>
      </div>
    </header>
  );
}
