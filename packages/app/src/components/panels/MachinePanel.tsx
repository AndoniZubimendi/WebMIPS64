// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { currentPc } from '../../lib/currentCycle';
import type { StagePalette } from '../../lib/palettes';
import { PANEL_CLASS } from '../../lib/panelStyles';
import { type LayoutMode, type MachineView, pcHex, type RegisterTab } from '../../lib/ui';
import { Stat } from '../Stat';
import { CyclesView } from './CyclesView';
import { DataSplitPanel } from './DataSplitPanel';
import { MemoryView } from './MemoryView';
import { PipelineView } from './PipelineView';
import { RegistersView } from './RegistersView';

const DESKTOP_MACHINE_TABS = [
  ['cycles', 'machine.cycles'],
  ['regs', 'machine.registers'],
  ['memory', 'machine.memory'],
  ['pipeline', 'machine.pipeline'],
] as const;

const MOBILE_MACHINE_TABS = [
  ['cycles', 'machine.cycles'],
  ['regs', 'machine.registers'],
  ['memory', 'machine.memory'],
  ['pipeline', 'machine.pipeline'],
  ['stats', 'machine.stats'],
] as const;

const SPLIT_MACHINE_TABS = [
  ['data', 'machine.data'],
  ['cycles', 'machine.cycles'],
  ['pipeline', 'machine.pipeline'],
] as const;

function tabClass(active: boolean, compact = false): string {
  const size = compact ? 'min-h-8 text-[11px]' : 'min-h-9 text-xs';
  return `flex-1 rounded-lg border-0 px-1.5 py-1 font-semibold hover:bg-surface-muted max-[420px]:px-0.5 ${size} ${
    active ? 'bg-surface-muted text-brand-text' : 'bg-transparent text-ink-muted'
  }`;
}

interface MachinePanelProps {
  palette: StagePalette;
  snapshot: SnapshotView | null;
  program: ProgramView | null;
  machineView: MachineView;
  onMachineViewChange: (view: MachineView) => void;
  registerTab: RegisterTab;
  onRegisterTabChange: (tab: RegisterTab) => void;
  onlyUsedRegisters: boolean;
  onOnlyUsedRegistersChange: (value: boolean) => void;
  onlyWritten: boolean;
  onOnlyWrittenChange: (value: boolean) => void;
  layout: LayoutMode;
  showDataSplit: boolean;
  fallbackView: MachineView;
}

export function MachinePanel({
  palette,
  snapshot,
  program,
  machineView,
  onMachineViewChange,
  registerTab,
  onRegisterTabChange,
  onlyUsedRegisters,
  onOnlyUsedRegistersChange,
  onlyWritten,
  onOnlyWrittenChange,
  layout,
  showDataSplit,
  fallbackView,
}: MachinePanelProps) {
  const { t } = useI18n();

  const effectiveView: MachineView = showDataSplit
    ? machineView === 'regs' ||
      machineView === 'memory' ||
      machineView === 'data' ||
      machineView === 'stats'
      ? 'data'
      : machineView
    : machineView === 'data' || (machineView === 'stats' && layout !== 'mobile')
      ? fallbackView
      : machineView;

  const tabs = showDataSplit
    ? SPLIT_MACHINE_TABS
    : layout === 'mobile'
      ? MOBILE_MACHINE_TABS
      : DESKTOP_MACHINE_TABS;

  return (
    <section className={`${PANEL_CLASS} machine-panel`}>
      <div
        className="segmented flex shrink-0 gap-1 border-b border-line px-2 py-1.5"
        role="tablist"
        aria-label={t('machine.tabsAria')}
      >
        {tabs.map(([id, labelKey]) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={effectiveView === id}
            className={tabClass(effectiveView === id)}
            onClick={() => onMachineViewChange(id)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      {effectiveView === 'data' ? (
        <DataSplitPanel
          snapshot={snapshot}
          program={program}
          registerTab={registerTab}
          onRegisterTabChange={onRegisterTabChange}
          onlyUsedRegisters={onlyUsedRegisters}
          onOnlyUsedRegistersChange={onOnlyUsedRegistersChange}
          onlyWritten={onlyWritten}
          onOnlyWrittenChange={onOnlyWrittenChange}
        />
      ) : (
        <section
          className="machine-body min-h-0 flex-1 overflow-auto pb-3"
          aria-label={t('machine.contentAria')}
          tabIndex={0}
        >
          {effectiveView === 'cycles' && (
            <CyclesView palette={palette} snapshot={snapshot} layout={layout} />
          )}

          {effectiveView === 'pipeline' && <PipelineView palette={palette} snapshot={snapshot} />}

          {effectiveView === 'regs' && (
            <RegistersView
              snapshot={snapshot}
              program={program}
              registerTab={registerTab}
              onRegisterTabChange={onRegisterTabChange}
              onlyUsedRegisters={onlyUsedRegisters}
              onOnlyUsedRegistersChange={onOnlyUsedRegistersChange}
            />
          )}

          {effectiveView === 'memory' && (
            <MemoryView
              snapshot={snapshot}
              onlyWritten={onlyWritten}
              onOnlyWrittenChange={onOnlyWrittenChange}
            />
          )}

          {effectiveView === 'stats' && (
            <>
              <h3 className="mx-3 mb-1 mt-3 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                {t('machine.execution')}
              </h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-1.5 px-3 py-2">
                <Stat label={t('machine.cycles')} value={snapshot?.cycles ?? 0} />
                <Stat label={t('machine.instructionsStat')} value={snapshot?.instructions ?? 0} />
                <Stat
                  label="CPI"
                  value={
                    snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—'
                  }
                />
                <Stat label="PC" value={pcHex(currentPc(snapshot))} />
              </div>
              <h3 className="mx-3 mb-1 mt-3 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                {t('machine.stalls')}
              </h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-1.5 px-3 py-2">
                <Stat label="RAW" value={snapshot?.stats.rawStalls ?? 0} />
                <Stat label="WAW" value={snapshot?.stats.wawStalls ?? 0} />
                <Stat label="WAR" value={snapshot?.stats.warStalls ?? 0} />
                <Stat
                  label={t('machine.structural')}
                  value={snapshot?.stats.structuralStalls ?? 0}
                />
                <Stat
                  label={t('machine.branchTaken')}
                  value={snapshot?.stats.branchTakenStalls ?? 0}
                />
                <Stat
                  label={t('machine.misprediction')}
                  value={snapshot?.stats.branchMispredictionStalls ?? 0}
                />
              </div>
              <h3 className="mx-3 mb-1 mt-3 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                {t('machine.memoryAccesses')}
              </h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-1.5 px-3 py-2">
                <Stat label={t('machine.loads')} value={snapshot?.stats.loads ?? 0} />
                <Stat label={t('machine.stores')} value={snapshot?.stats.stores ?? 0} />
              </div>
            </>
          )}
        </section>
      )}
    </section>
  );
}
