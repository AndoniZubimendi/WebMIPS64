import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { eventLabel, isErrorEvent, isStallEvent } from '../../lib/events';
import { PANEL_CLASS, PANEL_HEAD_CLASS, PANEL_TITLE_CLASS } from '../../lib/panelStyles';
import { stageColor, textOnStage } from '../../lib/stages';
import type { EventFilter } from '../../lib/ui';

const EVENT_FILTERS = [
  ['all', 'events.all'],
  ['stalls', 'events.stalls'],
  ['errors', 'events.errors'],
] as const;

interface EventsPanelProps {
  snapshot: SnapshotView | null;
  eventFilter: EventFilter;
  onEventFilterChange: (filter: EventFilter) => void;
  onGoToCycle: (cycle: number) => void;
}

export function EventsPanel({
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
      <div className="events-filter">
        {EVENT_FILTERS.map(([id, labelKey]) => (
          <button
            type="button"
            key={id}
            className={eventFilter === id ? 'active' : ''}
            onClick={() => onEventFilterChange(id)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>
      {visibleEvents.length === 0 ? (
        <div className="empty-state">{t('events.empty')}</div>
      ) : (
        <div className="event-list" ref={listRef}>
          <div className="event-header" aria-hidden="true">
            <span>{t('events.cycle')}</span>
            <span>{t('events.event')}</span>
            <span>{t('events.stage')}</span>
            <span>{t('events.register')}</span>
          </div>
          {visibleEvents.map((event, index) => {
            const color = event.stage ? stageColor(event.stage) : undefined;
            return (
              <button
                type="button"
                key={`${event.cycle}-${event.code}-${index}`}
                className="event-row"
                title={t('events.goToCycle', { cycle: event.cycle })}
                onClick={() => onGoToCycle(event.cycle)}
              >
                <span className="event-cycle">c{event.cycle}</span>
                <span
                  className={`event-kind ${
                    isErrorEvent(event.code) ? 'error' : isStallEvent(event.code) ? 'stall' : ''
                  }`}
                >
                  {eventLabel(event.code, language)}
                </span>
                {event.stage ? (
                  <span
                    className="event-stage"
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
                <span className="event-reg">{event.reg ?? ''}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
