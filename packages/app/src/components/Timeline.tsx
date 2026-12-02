import type { TimeTravelView } from '@webmips64/core/view';

interface TimelineProps {
  timeTravel: TimeTravelView | undefined;
  canStepBack: boolean;
  canStepForward: boolean;
  busy: boolean;
  running: boolean;
  onStepBack: () => void;
  onStepForward: () => void;
  onGoToSnapshot: (index: number) => void;
}

export function Timeline({
  timeTravel,
  canStepBack,
  canStepForward,
  busy,
  running,
  onStepBack,
  onStepForward,
  onGoToSnapshot,
}: TimelineProps) {
  return (
    <div className="timeline">
      <button
        type="button"
        className="link"
        aria-label="Ciclo anterior"
        disabled={!canStepBack || busy || running}
        onClick={onStepBack}
      >
        ◀
      </button>
      <input
        type="range"
        min={0}
        max={Math.max(0, (timeTravel?.length ?? 1) - 1)}
        value={timeTravel?.position ?? 0}
        disabled={!timeTravel || timeTravel.length <= 1 || busy || running}
        aria-label="Posición en el historial"
        onChange={(event) => onGoToSnapshot(Number(event.target.value))}
      />
      <button
        type="button"
        className="link"
        aria-label="Ciclo siguiente"
        disabled={!canStepForward || busy || running}
        onClick={onStepForward}
      >
        ▶
      </button>
      <span className="hint">
        {timeTravel ? `Ciclo ${timeTravel.cycle}/${timeTravel.lastCycle}` : 'Sin historial'}
      </span>
    </div>
  );
}
