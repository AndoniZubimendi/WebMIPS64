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
    <header className="appbar">
      <div className="brand">
        Web<span>MIPS64</span>
      </div>
      <div className="toolbar">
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
          className="primary"
          onClick={onRun}
          disabled={disabled || running}
          title={t('header.runTitle')}
          aria-keyshortcuts="F4"
        >
          {t('header.run')}
        </button>
        <button
          type="button"
          className="danger"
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
