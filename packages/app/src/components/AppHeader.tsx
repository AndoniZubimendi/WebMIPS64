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
        <button type="button" onClick={onStep} disabled={disabled || running}>
          Paso
        </button>
        <button type="button" onClick={onStepMulti} disabled={disabled || running}>
          +{stepCount}
        </button>
        <button type="button" className="primary" onClick={onRun} disabled={disabled || running}>
          Ejecutar
        </button>
        <button type="button" className="danger" onClick={onStop} disabled={!running}>
          Detener
        </button>
      </div>
    </header>
  );
}
