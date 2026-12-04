// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { currentPc } from '../../lib/currentCycle';
import { PANEL_CLASS } from '../../lib/panelStyles';
import { collectUsedRegisters } from '../../lib/registers';
import { type LayoutMode, type MachineView, pcHex, type RegisterTab } from '../../lib/ui';
import { Stat } from '../Stat';
import { CyclesView } from './CyclesView';
import { PipelineView } from './PipelineView';

const MACHINE_TABS = [
  ['cycles', 'machine.cycles'],
  ['regs', 'machine.registers'],
  ['memory', 'machine.memory'],
  ['pipeline', 'machine.pipeline'],
  ['stats', 'machine.stats'],
] as const;

function tabClass(active: boolean, compact = false): string {
  const size = compact ? 'min-h-8 text-[11px]' : 'min-h-9 text-xs';
  return `flex-1 rounded-lg border-0 px-1.5 py-1 font-semibold hover:bg-surface-muted max-[420px]:px-0.5 ${size} ${
    active ? 'bg-surface-muted text-brand-text' : 'bg-transparent text-ink-muted'
  }`;
}

interface MachinePanelProps {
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
}

export function MachinePanel({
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
}: MachinePanelProps) {
  const { t } = useI18n();
  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );
  const usedRegisters = collectUsedRegisters(program, snapshot);
  const integerRegisters = (snapshot?.regs ?? [])
    .map((reg, index) => ({ reg, index }))
    .filter(({ index }) => !onlyUsedRegisters || usedRegisters.int.has(index));
  const floatRegisters = (snapshot?.fregs ?? [])
    .map((reg, index) => ({ reg, index }))
    .filter(({ index }) => !onlyUsedRegisters || usedRegisters.fp.has(index));

  return (
    <section className={`${PANEL_CLASS} machine-panel`}>
      <div
        className="segmented flex shrink-0 gap-1 border-b border-line px-2 py-1.5"
        role="tablist"
        aria-label={t('machine.tabsAria')}
      >
        {MACHINE_TABS.map(([id, labelKey]) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={machineView === id}
            className={tabClass(machineView === id)}
            onClick={() => onMachineViewChange(id)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      <section
        className="machine-body min-h-0 flex-1 overflow-auto pb-3"
        aria-label={t('machine.contentAria')}
        tabIndex={0}
      >
        {machineView === 'cycles' && <CyclesView snapshot={snapshot} layout={layout} />}

        {machineView === 'pipeline' && <PipelineView snapshot={snapshot} />}

        {machineView === 'regs' && (
          <>
            <div className="memory-toolbar flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
              <fieldset
                className="segmented reg-tabs m-0 flex min-w-0 flex-1 gap-1 border-0 p-0"
                aria-label={t('machine.registerTypeAria')}
              >
                <button
                  type="button"
                  className={tabClass(registerTab === 'int', true)}
                  aria-pressed={registerTab === 'int'}
                  onClick={() => onRegisterTabChange('int')}
                >
                  {t('machine.integerRegisters')}
                </button>
                <button
                  type="button"
                  className={tabClass(registerTab === 'fp', true)}
                  aria-pressed={registerTab === 'fp'}
                  onClick={() => onRegisterTabChange('fp')}
                >
                  {t('machine.floatingPoint')}
                </button>
              </fieldset>
              <label className="inline-flex items-center gap-[7px] text-xs text-ink-muted">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-text"
                  checked={onlyUsedRegisters}
                  onChange={(event) => onOnlyUsedRegistersChange(event.target.checked)}
                />
                {t('machine.onlyUsed')}
              </label>
            </div>
            {registerTab === 'int' ? (
              integerRegisters.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-ink-muted">
                  {t('machine.noUsedRegisters')}
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-3 gap-y-px px-3 py-2">
                  {integerRegisters.map(({ reg, index }) => (
                    <div
                      className="reg-row flex items-baseline justify-between gap-2.5 rounded-md px-1.5 py-[5px] odd:bg-surface-muted"
                      key={`r${index}`}
                    >
                      <span className="reg-name min-w-[52px] font-mono text-xs text-ink-muted">
                        {reg.name}
                      </span>
                      <span
                        className={`reg-value font-mono source-${reg.source} truncate text-xs tracking-[0.02em]`}
                      >
                        {reg.value}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : floatRegisters.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-ink-muted">
                {t('machine.noUsedRegisters')}
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-3 gap-y-px px-3 py-2">
                {floatRegisters.map(({ reg, index }) => (
                  <div
                    className="reg-row flex items-baseline justify-between gap-2.5 rounded-md px-1.5 py-[5px] odd:bg-surface-muted"
                    key={`f${index}`}
                  >
                    <span className="reg-name min-w-[52px] font-mono text-xs text-ink-muted">
                      {reg.name}
                    </span>
                    <span
                      className={`reg-value font-mono source-${reg.source} truncate text-xs tracking-[0.02em]`}
                    >
                      {reg.bits}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {machineView === 'memory' && (
          <>
            <div className="memory-toolbar flex items-center justify-between gap-2 border-b border-line px-3 py-2">
              <label className="inline-flex items-center gap-[7px] text-xs text-ink-muted">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-text"
                  checked={onlyWritten}
                  onChange={(event) => onOnlyWrittenChange(event.target.checked)}
                />
                {t('machine.onlyWritten')}
              </label>
              <span className="text-[11px] text-ink-muted">
                {t('machine.words', { count: memoryRows.length })}
              </span>
            </div>
            {memoryRows.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-ink-muted">
                {t('machine.noWritten')}
              </div>
            ) : (
              <div className="flex flex-col">
                {memoryRows.map((word) => (
                  <div
                    className="mem-row grid grid-cols-[62px_136px_minmax(0,1fr)] items-baseline gap-2 px-3 py-1 even:bg-surface-muted"
                    key={word.addr}
                  >
                    <span className="font-mono mem-addr text-[11px] text-ink-muted">
                      0x{word.addr.toString(16).padStart(4, '0')}
                    </span>
                    <span className="font-mono mem-val truncate text-[11px]">{word.value}</span>
                    <span className="mem-text truncate text-[11px] text-ink-muted">
                      {word.text || (word.label ? `${word.label}:` : '')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {machineView === 'stats' && (
          <>
            <h3 className="mx-3 mb-1 mt-3 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              {t('machine.execution')}
            </h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-1.5 px-3 py-2">
              <Stat label={t('machine.cycles')} value={snapshot?.cycles ?? 0} />
              <Stat label={t('machine.instructionsStat')} value={snapshot?.instructions ?? 0} />
              <Stat
                label="CPI"
                value={snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—'}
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
              <Stat label={t('machine.structural')} value={snapshot?.stats.structuralStalls ?? 0} />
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
              <Stat label={t('machine.codeSize')} value={`${snapshot?.stats.codeSize ?? 0} B`} />
              <Stat label={t('machine.dataSize')} value={`${snapshot?.stats.dataSize ?? 0} B`} />
            </div>
          </>
        )}
      </section>
    </section>
  );
}
