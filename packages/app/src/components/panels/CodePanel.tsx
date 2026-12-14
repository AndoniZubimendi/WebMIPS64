import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { currentCycleEntries, currentIfAddress } from '../../lib/currentCycle';
import type { StagePalette } from '../../lib/palettes';
import { PANEL_CLASS, PANEL_HEAD_CLASS, PANEL_TITLE_CLASS } from '../../lib/panelStyles';
import { stageColor } from '../../lib/stages';

interface CodePanelProps {
  palette: StagePalette;
  program: ProgramView | null;
  snapshot: SnapshotView | null;
  busy: boolean;
  running: boolean;
  onToggleBreakpoint: (address: number) => void;
}

export function CodePanel({
  palette,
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
      <div className="code-list min-h-0 flex-1 overflow-auto pb-2" ref={listRef}>
        {codeLines.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-ink-muted">{t('code.empty')}</div>
        ) : (
          codeLines.map((line) => {
            const hasBreakpoint = snapshot?.breakpoints.includes(line.addr) ?? false;
            const atPc = currentIf === line.addr;
            const stage = stagesByAddr.get(line.addr);
            const color = stage ? stageColor(stage, palette) : undefined;
            return (
              <div
                key={line.addr}
                className={`code-row grid grid-cols-[28px_52px_70px_minmax(0,1fr)] items-center gap-1.5 border-l-[3px] border-l-transparent px-2 py-[3px] text-[11px] even:bg-surface-muted max-[380px]:grid-cols-[26px_48px_minmax(0,1fr)] ${
                  atPc ? 'pc' : ''
                } ${stage ? 'current-instruction' : ''}`}
                data-stage={stage}
                style={
                  color ? { borderLeftColor: color, backgroundColor: `${color}24` } : undefined
                }
              >
                <button
                  type="button"
                  className={`code-bp h-[26px] min-h-[26px] w-[26px] rounded-md border-0 bg-transparent p-0 text-[11px] ${
                    hasBreakpoint ? 'text-[#2563eb] opacity-100' : 'text-ink-muted opacity-45'
                  }`}
                  aria-label={t('code.toggleBreakpoint', { addr: line.addr.toString(16) })}
                  aria-pressed={hasBreakpoint}
                  disabled={running || busy}
                  onClick={() => onToggleBreakpoint(line.addr)}
                >
                  ●
                </button>
                <span className="font-mono code-addr text-[10px] text-ink-muted">
                  0x{line.addr.toString(16).padStart(4, '0')}
                </span>
                <span className="font-mono code-word truncate text-[10px] text-ink-muted max-[380px]:hidden">
                  {line.word}
                </span>
                <span
                  className="code-text overflow-hidden text-ellipsis whitespace-pre"
                  title={line.text}
                >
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
