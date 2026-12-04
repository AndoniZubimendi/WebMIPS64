import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { type CSSProperties, useEffect, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { currentCycleEntries, currentIfAddress } from '../../lib/currentCycle';
import { PANEL_CLASS, PANEL_HEAD_CLASS, PANEL_TITLE_CLASS } from '../../lib/panelStyles';
import { stageColor } from '../../lib/stages';

interface CodePanelProps {
  program: ProgramView | null;
  snapshot: SnapshotView | null;
  busy: boolean;
  running: boolean;
  onToggleBreakpoint: (address: number) => void;
}

export function CodePanel({
  program,
  snapshot,
  busy,
  running,
  onToggleBreakpoint,
}: CodePanelProps) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const codeLines = (program?.code ?? []).filter((line) => line.used);
  const currentIf = currentIfAddress(snapshot);
  const stagesByAddr = new Map(
    currentCycleEntries(snapshot).map((entry) => [entry.addr, entry.stage]),
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scrollear cuando cambia el IF del ciclo actual o se reensambla el programa.
  useEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>('.code-row.pc');
    row?.scrollIntoView({ block: 'center' });
  }, [currentIf, program]);

  return (
    <section className={`${PANEL_CLASS} code-panel`}>
      <div className={PANEL_HEAD_CLASS}>
        <h2 className={PANEL_TITLE_CLASS}>{t('code.title')}</h2>
        <span className="hint">{t('code.instructions', { count: codeLines.length })}</span>
      </div>
      <div className="code-list" ref={listRef}>
        {codeLines.length === 0 ? (
          <div className="empty-state">{t('code.empty')}</div>
        ) : (
          codeLines.map((line) => {
            const hasBreakpoint = snapshot?.breakpoints.includes(line.addr) ?? false;
            const atPc = currentIf === line.addr;
            const stage = stagesByAddr.get(line.addr);
            const rowStyle = stage
              ? ({
                  '--code-stage-color': stageColor(stage),
                  '--code-stage-bg': `${stageColor(stage)}24`,
                } as CSSProperties)
              : undefined;
            return (
              <div
                key={line.addr}
                className={`code-row ${atPc ? 'pc' : ''} ${stage ? 'current-instruction' : ''}`}
                data-stage={stage}
                style={rowStyle}
              >
                <button
                  type="button"
                  className={`code-bp ${hasBreakpoint ? 'active' : ''}`}
                  aria-label={t('code.toggleBreakpoint', { addr: line.addr.toString(16) })}
                  aria-pressed={hasBreakpoint}
                  disabled={running || busy}
                  onClick={() => onToggleBreakpoint(line.addr)}
                >
                  ●
                </button>
                <span className="mono code-addr">0x{line.addr.toString(16).padStart(4, '0')}</span>
                <span className="mono code-word">{line.word}</span>
                <span className="code-text" title={line.text}>
                  {line.text}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
