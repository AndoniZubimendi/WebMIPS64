import type { TimeTravelView } from '@webmips64/core/view';
import { useI18n } from '../hooks/useI18n';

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
  const { t } = useI18n();

  return (
    <div className="timeline">
      <button
        type="button"
        className="link"
        aria-label={t('timeline.previous')}
        title={t('timeline.previousTitle')}
        aria-keyshortcuts="Shift+F7"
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
        aria-label={t('timeline.position')}
        onChange={(event) => onGoToSnapshot(Number(event.target.value))}
      />
      <button
        type="button"
        className="link"
        aria-label={t('timeline.next')}
        title={t('timeline.nextTitle')}
        aria-keyshortcuts="Shift+F8"
        disabled={!canStepForward || busy || running}
        onClick={onStepForward}
      >
        ▶
      </button>
      <span className="hint">
        {timeTravel
          ? t('timeline.cycle', { cycle: timeTravel.cycle, total: timeTravel.lastCycle })
          : t('timeline.noHistory')}
      </span>
    </div>
  );
}
