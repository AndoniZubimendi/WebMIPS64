// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { cycleCellCause, cycleCellLabel } from '../../lib/cycles';
import { stageColor, textOnStage } from '../../lib/stages';
import { CYCLE_CELL, type LayoutMode } from '../../lib/ui';

interface CyclesViewProps {
  snapshot: SnapshotView | null;
  layout: LayoutMode;
}

export function CyclesView({ snapshot, layout }: CyclesViewProps) {
  const { t } = useI18n();
  const cyclesRef = useRef<HTMLElement>(null);
  // El historial puede incluir la entrada de la próxima instrucción antes de
  // que haya entrado al cauce: no tiene celdas de etapas y no debe mostrarse ni
  // contar para las columnas de ciclos.
  const historyRows = (snapshot?.history ?? [])
    .filter((entry) => entry.cells.length > 0)
    .slice(-60);
  const historyBase = historyRows.length
    ? Math.min(...historyRows.map((entry) => entry.startCycle))
    : 0;
  const historyEnd = historyRows.length
    ? Math.max(
        ...historyRows.map((entry) => entry.startCycle + Math.max(0, entry.cells.length - 1)),
      )
    : 0;
  const historyCols = Math.max(1, historyEnd - historyBase + 1);
  const currentCycle = snapshot?.cycles ?? 0;
  const currentIndex = currentCycle - 1;
  const showCurrent =
    currentCycle > 0 && currentIndex >= historyBase && currentIndex < historyBase + historyCols;

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scrollear al final al cambiar de layout o historial.
  useEffect(() => {
    const element = cyclesRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, [layout, historyRows.length]);

  return (
    <>
      <div className="cycles-heading">
        <h3 className="section-title">{t('cycles.title')}</h3>
        <span className="hint">
          {currentCycle > 0 ? `${t('cycles.current', { cycle: currentCycle })} · ` : ''}
          {t('cycles.lastInstructions', { count: historyRows.length })}
        </span>
      </div>
      {historyRows.length === 0 ? (
        <div className="empty-state">{t('cycles.empty')}</div>
      ) : (
        <section
          className="cycles-view"
          ref={cyclesRef}
          aria-label={t('cycles.historyAria')}
          tabIndex={0}
        >
          <div className="cycles-inner" style={{ width: 96 + historyCols * CYCLE_CELL }}>
            {showCurrent && (
              <span
                className="cycles-current-band"
                style={{
                  left: 96 + (currentIndex - historyBase) * CYCLE_CELL,
                  width: CYCLE_CELL,
                }}
                aria-hidden="true"
              />
            )}
            <div className="cycles-header">
              <div className="cycles-corner">{t('cycles.instruction')}</div>
              <div className="cycles-header-track" style={{ width: historyCols * CYCLE_CELL }}>
                {Array.from({ length: historyCols }, (_, i) => (
                  <span
                    key={i}
                    className="cycle-head"
                    style={{ left: i * CYCLE_CELL, width: CYCLE_CELL }}
                  >
                    {historyBase + i + 1}
                  </span>
                ))}
              </div>
            </div>
            {historyRows.map((entry, index) => (
              <div className="cycles-row" key={`${entry.addr}-${entry.startCycle}-${index}`}>
                <div className="cycles-label">
                  <span className="mono" title={entry.mnemonic}>
                    {entry.mnemonic || `0x${entry.addr.toString(16)}`}
                  </span>
                </div>
                <div className="cycles-track" style={{ width: historyCols * CYCLE_CELL }}>
                  {entry.cells.map((cell, cellIndex) => {
                    if (!cell.stage) return null;
                    const color = stageColor(cell.stage);
                    const cause = cycleCellCause(entry, cellIndex);
                    return (
                      <span
                        key={cellIndex}
                        className={`cycle-cell ${cause ? 'cause' : ''}`}
                        style={{
                          left: (entry.startCycle - historyBase + cellIndex) * CYCLE_CELL + 1,
                          width: CYCLE_CELL - 2,
                          backgroundColor: color,
                          color: textOnStage(color),
                        }}
                        title={
                          cell.cause
                            ? t('cycles.tooltipCause', {
                                cycle: entry.startCycle + cellIndex + 1,
                                stage: cell.stage,
                                cause: cell.cause,
                              })
                            : t('cycles.tooltip', {
                                cycle: entry.startCycle + cellIndex + 1,
                                stage: cell.stage,
                              })
                        }
                      >
                        {cycleCellLabel(entry, cellIndex)}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
