import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';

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
  const listRef = useRef<HTMLDivElement>(null);
  const codeLines = (program?.code ?? []).filter((line) => line.used);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scrollear cuando cambia el PC o se reensambla el programa.
  useEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>('.code-row.pc');
    row?.scrollIntoView({ block: 'center' });
  }, [snapshot?.pc, program]);

  return (
    <section className="panel code-panel">
      <div className="panel-head">
        <h2>Código</h2>
        <span className="hint">{codeLines.length} instrucciones</span>
      </div>
      <div className="code-list" ref={listRef}>
        {codeLines.length === 0 ? (
          <div className="empty-state">Ensamblá un programa para ver el código.</div>
        ) : (
          codeLines.map((line) => {
            const hasBreakpoint = snapshot?.breakpoints.includes(line.addr) ?? false;
            const atPc = snapshot?.pc === line.addr;
            return (
              <div key={line.addr} className={`code-row ${atPc ? 'pc' : ''}`}>
                <button
                  type="button"
                  className={`code-bp ${hasBreakpoint ? 'active' : ''}`}
                  aria-label={`Alternar breakpoint en 0x${line.addr.toString(16)}`}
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
