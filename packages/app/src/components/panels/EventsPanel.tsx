import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { eventLabel, isErrorEvent, isStallEvent } from '../../lib/events';
import type { StagePalette } from '../../lib/palettes';
import { PANEL_CLASS, PANEL_HEAD_CLASS, PANEL_TITLE_CLASS } from '../../lib/panelStyles';
import { stageColor, textOnStage } from '../../lib/stages';
import type { EventFilter } from '../../lib/ui';

const EVENT_FILTERS = [
  ['all', 'events.all'],
  ['stalls', 'events.stalls'],
  ['errors', 'events.errors'],
] as const;

interface EventsPanelProps {
  palette: StagePalette;
  snapshot: SnapshotView | null;
  eventFilter: EventFilter;
  onEventFilterChange: (filter: EventFilter) => void;
  onGoToCycle: (cycle: number) => void;
}

export function EventsPanel({
  palette,
  snapshot,
  eventFilter,
  onEventFilterChange,
  onGoToCycle,
}: EventsPanelProps) {
  const { language, t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const visibleEvents = (snapshot?.eventLog ?? []).filter((event) => {
    if (eventFilter === 'stalls') return isStallEvent(event.code);
    if (eventFilter === 'errors') return isErrorEvent(event.code);
    return true;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: seguir el final de la bitácora al llegar eventos nuevos.
  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [visibleEvents.length]);

  return (
    <section className={`${PANEL_CLASS} events-panel`}>
      <div className={PANEL_HEAD_CLASS}>
        <h2 className={PANEL_TITLE_CLASS}>{t('events.title')}</h2>
        <span className="hint">{t('events.count', { count: visibleEvents.length })}</span>
      </div>
      <div className="events-filter flex shrink-0 gap-1 border-b border-line px-2 py-1.5">
        {EVENT_FILTERS.map(([id, labelKey]) => (
          <button
            type="button"
            key={id}
            className={`min-h-8 flex-1 rounded-lg border-0 text-xs font-semibold hover:bg-surface-muted ${
              eventFilter === id
                ? 'bg-surface-muted text-brand-text'
                : 'bg-transparent text-ink-muted'
            }`}
            aria-pressed={eventFilter === id}
            onClick={() => onEventFilterChange(id)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>
      {visibleEvents.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-ink-muted">{t('events.empty')}</div>
      ) : (
        <div className="event-list min-h-0 flex-1 overflow-auto" ref={listRef}>
          <div
            className="event-header sticky top-0 z-[1] grid grid-cols-[38px_minmax(70px,auto)_36px_minmax(0,1fr)] items-center gap-1.5 border-b border-line bg-surface px-2.5 py-1 text-[9px] uppercase tracking-[0.04em] text-ink-muted"
            aria-hidden="true"
          >
            <span>{t('events.cycle')}</span>
            <span>{t('events.event')}</span>
            <span>{t('events.stage')}</span>
            <span>{t('events.register')}</span>
          </div>
          {visibleEvents.map((event, index) => {
            const color = event.stage ? stageColor(event.stage, palette) : undefined;
            return (
              <button
                type="button"
                key={`${event.cycle}-${event.code}-${index}`}
                className="event-row grid min-h-[30px] w-full grid-cols-[38px_minmax(70px,auto)_36px_minmax(0,1fr)] items-center gap-1.5 rounded-none border-0 border-b border-line bg-transparent px-2.5 py-1 text-left text-[11px] font-normal even:bg-surface-muted"
                title={t('events.goToCycle', { cycle: event.cycle })}
                onClick={() => onGoToCycle(event.cycle)}
              >
                <span className="event-cycle font-mono text-[10px] text-ink-muted">
                  c{event.cycle}
                </span>
                <span
                  className={`event-kind truncate font-bold ${
                    isErrorEvent(event.code)
                      ? 'text-danger'
                      : isStallEvent(event.code)
                        ? 'text-warning'
                        : ''
                  }`}
                >
                  {eventLabel(event.code, language)}
                </span>
                {event.stage ? (
                  <span
                    className="event-stage rounded-[3px] px-[3px] py-px text-center text-[9px] font-bold"
                    style={{
                      backgroundColor: color,
                      color: color ? textOnStage(color) : undefined,
                    }}
                  >
                    {event.stage}
                  </span>
                ) : (
                  <span />
                )}
                <span className="event-reg truncate font-mono text-[10px] text-ink-muted">
                  {event.reg ?? ''}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
