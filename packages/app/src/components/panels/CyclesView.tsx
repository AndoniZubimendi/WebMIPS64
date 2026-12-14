// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { cycleCellCause, cycleCellLabel } from '../../lib/cycles';
import type { StagePalette } from '../../lib/palettes';
import { stageColor, textOnStage } from '../../lib/stages';
import { CYCLE_CELL, type LayoutMode } from '../../lib/ui';

interface CyclesViewProps {
  palette: StagePalette;
  snapshot: SnapshotView | null;
  layout: LayoutMode;
}

export function CyclesView({ palette, snapshot, layout }: CyclesViewProps) {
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
      <div className="cycles-heading flex flex-wrap items-baseline justify-between gap-2 px-3 pb-1 pt-2.5">
        <h3 className="section-title m-0 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          {t('cycles.title')}
        </h3>
        <span className="hint text-right">
          {currentCycle > 0 ? `${t('cycles.current', { cycle: currentCycle })} · ` : ''}
          {t('cycles.lastInstructions', { count: historyRows.length })}
        </span>
      </div>
      {historyRows.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-ink-muted">{t('cycles.empty')}</div>
      ) : (
        <section
          className="cycles-view overflow-x-auto overflow-y-hidden pb-1.5"
          ref={cyclesRef}
          aria-label={t('cycles.historyAria')}
          tabIndex={0}
        >
          <div
            className="cycles-inner relative min-w-max"
            style={{ width: 96 + historyCols * CYCLE_CELL }}
          >
            {showCurrent && (
              <span
                className="cycles-current-band pointer-events-none absolute inset-y-0 z-[3] border-x border-brand bg-[rgba(97,161,70,0.1)]"
                style={{
                  left: 96 + (currentIndex - historyBase) * CYCLE_CELL,
                  width: CYCLE_CELL,
                }}
                aria-hidden="true"
              />
            )}
            <div className="cycles-header sticky top-0 z-[3] flex h-6 items-stretch border-b border-line bg-surface">
              <div className="cycles-corner sticky left-0 z-[4] flex w-24 flex-[0_0_96px] items-center border-r border-line bg-surface px-2 text-[9px] uppercase tracking-[0.04em] text-ink-muted">
                {t('cycles.instruction')}
              </div>
              <div
                className="cycles-header-track relative h-[23px] flex-none"
                style={{ width: historyCols * CYCLE_CELL }}
              >
                {Array.from({ length: historyCols }, (_, i) => (
                  <span
                    key={i}
                    className="cycle-head absolute top-[5px] text-center text-[9px] text-ink-muted"
                    style={{ left: i * CYCLE_CELL, width: CYCLE_CELL }}
                  >
                    {historyBase + i + 1}
                  </span>
                ))}
              </div>
            </div>
            {historyRows.map((entry, index) => (
              <div
                className="cycles-row flex h-[23px] items-stretch"
                key={`${entry.addr}-${entry.startCycle}-${index}`}
              >
                <div className="cycles-label sticky left-0 z-[4] flex w-24 min-w-0 flex-[0_0_96px] flex-col justify-center overflow-hidden border-r border-line bg-surface px-1.5">
                  <span
                    className="font-mono overflow-hidden text-[10px] leading-[1.1] text-ellipsis whitespace-nowrap"
                    title={
                      entry.mnemonic
                        ? `${entry.mnemonic} @ 0x${entry.addr.toString(16)}`
                        : `0x${entry.addr.toString(16)}`
                    }
                  >
                    {entry.mnemonic || `0x${entry.addr.toString(16)}`}
                  </span>
                </div>
                <div
                  className="cycles-track relative h-[23px] flex-none"
                  style={{ width: historyCols * CYCLE_CELL }}
                >
                  {entry.cells.map((cell, cellIndex) => {
                    if (!cell.stage) return null;
                    const color = stageColor(cell.stage, palette);
                    const cause = cycleCellCause(entry, cellIndex);
                    return (
                      <span
                        key={cellIndex}
                        className={`cycle-cell absolute top-0.5 z-[2] flex h-[19px] items-center justify-center overflow-hidden rounded-[3px] text-center text-[9px] font-bold ${
                          cause ? 'cause shadow-[inset_0_0_0_1px_rgba(127,29,29,0.75)]' : ''
                        }`}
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
