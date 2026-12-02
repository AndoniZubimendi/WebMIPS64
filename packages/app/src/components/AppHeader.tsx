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
          title="Paso (F7)"
          aria-keyshortcuts="F7"
        >
          Paso
        </button>
        <button
          type="button"
          onClick={onStepMulti}
          disabled={disabled || running}
          title="Multi-paso (F8)"
          aria-keyshortcuts="F8"
        >
          +{stepCount}
        </button>
        <button
          type="button"
          className="primary"
          onClick={onRun}
          disabled={disabled || running}
          title="Ejecutar (F4)"
          aria-keyshortcuts="F4"
        >
          Ejecutar
        </button>
        <button
          type="button"
          className="danger"
          onClick={onStop}
          disabled={!running}
          title="Detener (F5)"
          aria-keyshortcuts="F5"
        >
          Detener
        </button>
      </div>
    </header>
  );
}
