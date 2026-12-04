// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { currentPc } from '../../lib/currentCycle';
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
    <section className="panel machine-panel">
      <div className="segmented" role="tablist" aria-label={t('machine.tabsAria')}>
        {MACHINE_TABS.map(([id, labelKey]) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={machineView === id}
            className={machineView === id ? 'active' : ''}
            onClick={() => onMachineViewChange(id)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      <section className="machine-body" aria-label={t('machine.contentAria')} tabIndex={0}>
        {machineView === 'cycles' && <CyclesView snapshot={snapshot} layout={layout} />}

        {machineView === 'pipeline' && <PipelineView snapshot={snapshot} />}

        {machineView === 'regs' && (
          <>
            <div className="memory-toolbar reg-toolbar">
              <fieldset className="segmented reg-tabs" aria-label={t('machine.registerTypeAria')}>
                <button
                  type="button"
                  className={registerTab === 'int' ? 'active' : ''}
                  aria-pressed={registerTab === 'int'}
                  onClick={() => onRegisterTabChange('int')}
                >
                  {t('machine.integerRegisters')}
                </button>
                <button
                  type="button"
                  className={registerTab === 'fp' ? 'active' : ''}
                  aria-pressed={registerTab === 'fp'}
                  onClick={() => onRegisterTabChange('fp')}
                >
                  {t('machine.floatingPoint')}
                </button>
              </fieldset>
              <label className="check">
                <input
                  type="checkbox"
                  checked={onlyUsedRegisters}
                  onChange={(event) => onOnlyUsedRegistersChange(event.target.checked)}
                />
                {t('machine.onlyUsed')}
              </label>
            </div>
            {registerTab === 'int' ? (
              integerRegisters.length === 0 ? (
                <div className="empty-state">{t('machine.noUsedRegisters')}</div>
              ) : (
                <div className="reg-grid">
                  {integerRegisters.map(({ reg, index }) => (
                    <div className="reg-row" key={`r${index}`}>
                      <span className="reg-name">{reg.name}</span>
                      <span className={`reg-value mono source-${reg.source}`}>{reg.value}</span>
                    </div>
                  ))}
                </div>
              )
            ) : floatRegisters.length === 0 ? (
              <div className="empty-state">{t('machine.noUsedRegisters')}</div>
            ) : (
              <div className="reg-grid">
                {floatRegisters.map(({ reg, index }) => (
                  <div className="reg-row" key={`f${index}`}>
                    <span className="reg-name">{reg.name}</span>
                    <span className={`reg-value mono source-${reg.source}`}>{reg.bits}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {machineView === 'memory' && (
          <>
            <div className="memory-toolbar">
              <label className="check">
                <input
                  type="checkbox"
                  checked={onlyWritten}
                  onChange={(event) => onOnlyWrittenChange(event.target.checked)}
                />
                {t('machine.onlyWritten')}
              </label>
              <span className="hint">{t('machine.words', { count: memoryRows.length })}</span>
            </div>
            {memoryRows.length === 0 ? (
              <div className="empty-state">{t('machine.noWritten')}</div>
            ) : (
              <div className="mem-list">
                {memoryRows.map((word) => (
                  <div className="mem-row" key={word.addr}>
                    <span className="mono mem-addr">
                      0x{word.addr.toString(16).padStart(4, '0')}
                    </span>
                    <span className="mono mem-val">{word.value}</span>
                    <span className="mem-text">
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
            <h3 className="section-title">{t('machine.execution')}</h3>
            <div className="stats-grid">
              <Stat label={t('machine.cycles')} value={snapshot?.cycles ?? 0} />
              <Stat label={t('machine.instructionsStat')} value={snapshot?.instructions ?? 0} />
              <Stat
                label="CPI"
                value={snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—'}
              />
              <Stat label="PC" value={pcHex(currentPc(snapshot))} />
            </div>
            <h3 className="section-title">{t('machine.stalls')}</h3>
            <div className="stats-grid">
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
            <h3 className="section-title">{t('machine.memoryAccesses')}</h3>
            <div className="stats-grid">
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
