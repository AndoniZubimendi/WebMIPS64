import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { eventLabel, isErrorEvent, isStallEvent } from '../../lib/events';
import { stageColor, textOnStage } from '../../lib/stages';
import type { EventFilter } from '../../lib/ui';

const EVENT_FILTERS = [
  ['all', 'Todo'],
  ['stalls', 'Atascos'],
  ['errors', 'Errores'],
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
    <section className="panel events-panel">
      <div className="panel-head">
        <h2>Eventos</h2>
        <span className="hint">{visibleEvents.length} eventos</span>
      </div>
      <div className="events-filter">
        {EVENT_FILTERS.map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={eventFilter === id ? 'active' : ''}
            onClick={() => onEventFilterChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {visibleEvents.length === 0 ? (
        <div className="empty-state">Todavía no hay eventos.</div>
      ) : (
        <div className="event-list" ref={listRef}>
          {visibleEvents.map((event, index) => {
            const color = event.stage ? stageColor(event.stage) : undefined;
            return (
              <button
                type="button"
                key={`${event.cycle}-${event.code}-${index}`}
                className="event-row"
                title={`Ir al ciclo ${event.cycle}`}
                onClick={() => onGoToCycle(event.cycle)}
              >
                <span className="event-cycle">c{event.cycle}</span>
                <span
                  className={`event-kind ${
                    isErrorEvent(event.code) ? 'error' : isStallEvent(event.code) ? 'stall' : ''
                  }`}
                >
                  {eventLabel(event.code)}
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
