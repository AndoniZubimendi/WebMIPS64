interface AppHeaderProps {
  disabled: boolean;
  running: boolean;
  stepCount: number;
  fullscreenAvailable: boolean;
  fullscreenActive: boolean;
  onStep: () => void;
  onStepMulti: () => void;
  onRun: () => void;
  onStop: () => void;
  onToggleFullscreen: () => void;
}

export function AppHeader({
  disabled,
  running,
  stepCount,
  fullscreenAvailable,
  fullscreenActive,
  onStep,
  onStepMulti,
  onRun,
  onStop,
  onToggleFullscreen,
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
        {fullscreenAvailable && (
          <button
            type="button"
            className="icon-button"
            onClick={onToggleFullscreen}
            aria-label={fullscreenActive ? 'Salir de pantalla completa' : 'Pantalla completa'}
            aria-pressed={fullscreenActive}
            title={fullscreenActive ? 'Salir de pantalla completa' : 'Pantalla completa'}
          >
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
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
    </header>
  );
}
