// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { useI18n } from '../../hooks/useI18n';
import type { RegisterTab } from '../../lib/ui';
import { MemoryView } from './MemoryView';
import { RegistersView } from './RegistersView';

const RESIZE_HANDLE_CLASS =
  'panel-resize-handle flex-[0_0_8px] touch-none rounded bg-transparent transition-colors hover:bg-line data-[panel-group-direction=vertical]:cursor-row-resize data-[resize-handle-state=drag]:bg-line data-[resize-handle-state=hover]:bg-line';

interface DataSplitPanelProps {
  snapshot: SnapshotView | null;
  program: ProgramView | null;
  registerTab: RegisterTab;
  onRegisterTabChange: (tab: RegisterTab) => void;
  onlyUsedRegisters: boolean;
  onOnlyUsedRegistersChange: (value: boolean) => void;
  onlyWritten: boolean;
  onOnlyWrittenChange: (value: boolean) => void;
}

export function DataSplitPanel({
  snapshot,
  program,
  registerTab,
  onRegisterTabChange,
  onlyUsedRegisters,
  onOnlyUsedRegistersChange,
  onlyWritten,
  onOnlyWrittenChange,
}: DataSplitPanelProps) {
  const { t } = useI18n();

  return (
    <PanelGroup
      autoSaveId="webmips.panels.machine-data"
      direction="vertical"
      className="data-split-panel min-h-0 flex-1"
      keyboardResizeBy={2}
    >
      <Panel
        id="data-registers"
        order={1}
        defaultSize={50}
        minSize={20}
        className="flex min-h-0 flex-col overflow-hidden"
      >
        <div className="flex shrink-0 items-baseline justify-between gap-2 border-b border-line px-3 py-1.5">
          <h3 className="m-0 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
            {t('machine.registers')}
          </h3>
          <span className="hint">{t('machine.dataRegistersHint')}</span>
        </div>
        <section
          className="data-registers-body min-h-0 flex-1 overflow-auto pb-3"
          aria-label={t('machine.registersAria')}
          tabIndex={0}
        >
          <RegistersView
            snapshot={snapshot}
            program={program}
            registerTab={registerTab}
            onRegisterTabChange={onRegisterTabChange}
            onlyUsedRegisters={onlyUsedRegisters}
            onOnlyUsedRegistersChange={onOnlyUsedRegistersChange}
          />
        </section>
      </Panel>

      <PanelResizeHandle className={RESIZE_HANDLE_CLASS} aria-label={t('layout.resizeData')} />

      <Panel
        id="data-memory"
        order={2}
        defaultSize={50}
        minSize={20}
        className="flex min-h-0 flex-col overflow-hidden"
      >
        <div className="flex shrink-0 items-baseline justify-between gap-2 border-b border-line px-3 py-1.5">
          <h3 className="m-0 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
            {t('machine.memory')}
          </h3>
          <span className="hint">{t('machine.dataMemoryHint')}</span>
        </div>
        <section
          className="data-memory-body min-h-0 flex-1 overflow-auto pb-3"
          aria-label={t('machine.memoryAria')}
          tabIndex={0}
        >
          <MemoryView
            snapshot={snapshot}
            onlyWritten={onlyWritten}
            onOnlyWrittenChange={onOnlyWrittenChange}
          />
        </section>
      </Panel>
    </PanelGroup>
  );
}
