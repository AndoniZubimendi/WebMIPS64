// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import { registerName } from '@webmips64/core';
import type { SnapshotView } from '@webmips64/core/view';
import { type LayoutMode, type MachineView, pcHex } from '../../lib/ui';
import { Stat } from '../Stat';
import { CyclesView } from './CyclesView';
import { PipelineView } from './PipelineView';

const MACHINE_TABS = [
  ['cycles', 'Ciclos'],
  ['regs', 'Registros'],
  ['memory', 'Memoria'],
  ['pipeline', 'Pipeline'],
  ['stats', 'Stats'],
] as const;

interface MachinePanelProps {
  snapshot: SnapshotView | null;
  machineView: MachineView;
  onMachineViewChange: (view: MachineView) => void;
  onlyWritten: boolean;
  onOnlyWrittenChange: (value: boolean) => void;
  layout: LayoutMode;
}

export function MachinePanel({
  snapshot,
  machineView,
  onMachineViewChange,
  onlyWritten,
  onOnlyWrittenChange,
  layout,
}: MachinePanelProps) {
  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );

  return (
    <section className="panel machine-panel">
      <div className="segmented" role="tablist" aria-label="Máquina">
        {MACHINE_TABS.map(([id, label]) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={machineView === id}
            className={machineView === id ? 'active' : ''}
            onClick={() => onMachineViewChange(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="machine-body" aria-label="Contenido de la máquina" tabIndex={0}>
        {machineView === 'cycles' && <CyclesView snapshot={snapshot} layout={layout} />}

        {machineView === 'pipeline' && <PipelineView snapshot={snapshot} />}

        {machineView === 'regs' && (
          <>
            <h3 className="section-title">Registros enteros</h3>
            <div className="reg-grid">
              {(snapshot?.regs ?? []).map((reg, index) => (
                <div className="reg-row" key={`r${index}`}>
                  <span className="reg-name">{registerName(index, false)}</span>
                  <span className={`reg-value mono source-${reg.source}`}>{reg.value}</span>
                </div>
              ))}
            </div>
            <h3 className="section-title">Punto flotante</h3>
            <div className="reg-grid">
              {(snapshot?.fregs ?? []).map((reg, index) => (
                <div className="reg-row" key={`f${index}`}>
                  <span className="reg-name">f{index}</span>
                  <span className={`reg-value mono source-${reg.source}`}>{reg.bits}</span>
                </div>
              ))}
            </div>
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
                Solo escritas
              </label>
              <span className="hint">{memoryRows.length} palabras</span>
            </div>
            {memoryRows.length === 0 ? (
              <div className="empty-state">No hay palabras escritas todavía.</div>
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
            <h3 className="section-title">Ejecución</h3>
            <div className="stats-grid">
              <Stat label="Ciclos" value={snapshot?.cycles ?? 0} />
              <Stat label="Instrucciones" value={snapshot?.instructions ?? 0} />
              <Stat
                label="CPI"
                value={snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—'}
              />
              <Stat label="PC" value={pcHex(snapshot?.pc)} />
            </div>
            <h3 className="section-title">Atascos</h3>
            <div className="stats-grid">
              <Stat label="RAW" value={snapshot?.stats.rawStalls ?? 0} />
              <Stat label="WAW" value={snapshot?.stats.wawStalls ?? 0} />
              <Stat label="WAR" value={snapshot?.stats.warStalls ?? 0} />
              <Stat label="Estructurales" value={snapshot?.stats.structuralStalls ?? 0} />
              <Stat label="Branch taken" value={snapshot?.stats.branchTakenStalls ?? 0} />
              <Stat label="Mispredicción" value={snapshot?.stats.branchMispredictionStalls ?? 0} />
            </div>
            <h3 className="section-title">Memoria y accesos</h3>
            <div className="stats-grid">
              <Stat label="Loads" value={snapshot?.stats.loads ?? 0} />
              <Stat label="Stores" value={snapshot?.stats.stores ?? 0} />
              <Stat label="Código" value={`${snapshot?.stats.codeSize ?? 0} B`} />
              <Stat label="Datos" value={`${snapshot?.stats.dataSize ?? 0} B`} />
            </div>
          </>
        )}
      </section>
    </section>
  );
}
