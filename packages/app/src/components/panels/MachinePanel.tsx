import { registerName } from '@webmips64/core';
import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef } from 'react';
import { causeLabel, STAGE_COLORS, stageColor, textOnStage } from '../../lib/stages';
import { CYCLE_CELL, type LayoutMode, type MachineView, pcHex } from '../../lib/ui';
import { Stat } from '../Stat';
import { SvgStage } from '../SvgStage';

const MACHINE_TABS = [
  ['regs', 'Registros'],
  ['memory', 'Memoria'],
  ['cycles', 'Ciclos'],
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
  const cyclesRef = useRef<HTMLDivElement>(null);

  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );
  const historyRows = (snapshot?.history ?? []).slice(-60);
  const historyBase = historyRows.length
    ? Math.min(...historyRows.map((entry) => entry.startCycle))
    : 0;
  const historyEnd = historyRows.length
    ? Math.max(
        ...historyRows.map((entry) => entry.startCycle + Math.max(0, entry.cells.length - 1)),
      )
    : 0;
  const historyCols = Math.max(1, historyEnd - historyBase + 1);
  const pipe = snapshot?.pipeline;
  const addLatency = snapshot?.config.addLatency ?? 4;
  const mulLatency = snapshot?.config.mulLatency ?? 7;
  const addUnit = 100 / Math.max(1, addLatency);
  const mulUnit = 100 / Math.max(1, mulLatency);
  const addShift = addUnit / 2;
  const mulShift = mulUnit / 2;
  const addLastX = -150 + (2 + 3 * (addLatency - 1)) * addUnit + addShift;
  const mulLastX = -150 + (2 + 3 * (mulLatency - 1)) * mulUnit + mulShift;

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scrollear al final al cambiar de layout, vista o historial.
  useEffect(() => {
    if (machineView !== 'cycles') return;
    const element = cyclesRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, [layout, machineView, historyRows.length]);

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

      <div className="machine-body">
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

        {machineView === 'cycles' && (
          <>
            <h3 className="section-title">Pipeline</h3>
            <div className="pipeline-view">
              <svg
                className="pipeline-svg"
                viewBox="-550 -350 1100 800"
                role="img"
                aria-label="Diagrama del pipeline MIPS64"
              >
                <g stroke="var(--fg)" strokeWidth={6} fill="none" opacity={0.55}>
                  <line x1={-350} y1={0} x2={-300} y2={0} />
                  <line x1={-200} y1={60} x2={-50} y2={300} />
                  <line x1={50} y1={300} x2={200} y2={60} />
                  <line x1={300} y1={0} x2={350} y2={0} />

                  <line x1={-200} y1={-40} x2={-150 + addShift} y2={-60} />
                  <line x1={addLastX} y1={-60} x2={200} y2={-40} />
                  {Array.from({ length: Math.max(0, addLatency - 1) }, (_, i) => (
                    <line
                      key={`add-line-${i}`}
                      x1={-150 + (2 + 3 * i) * addUnit + addShift}
                      y1={-60}
                      x2={-150 + (3 + 3 * i) * addUnit + addShift}
                      y2={-60}
                    />
                  ))}

                  <line x1={-200} y1={40} x2={-150 + mulShift} y2={80} />
                  <line x1={mulLastX} y1={80} x2={200} y2={40} />
                  {Array.from({ length: Math.max(0, mulLatency - 1) }, (_, i) => (
                    <line
                      key={`mul-line-${i}`}
                      x1={-150 + (2 + 3 * i) * mulUnit + mulShift}
                      y1={80}
                      x2={-150 + (3 + 3 * i) * mulUnit + mulShift}
                      y2={80}
                    />
                  ))}

                  <line x1={-200} y1={-60} x2={-100} y2={-210} />
                  <line x1={100} y1={-210} x2={200} y2={-60} />
                </g>

                <SvgStage
                  x={-450}
                  y={-100}
                  w={100}
                  h={200}
                  label="IF"
                  slot={pipe?.if}
                  color={STAGE_COLORS.IF}
                />
                <SvgStage
                  x={-300}
                  y={-100}
                  w={100}
                  h={200}
                  label="ID"
                  slot={pipe?.id}
                  color={STAGE_COLORS.ID}
                />
                <SvgStage
                  x={-50}
                  y={200}
                  w={100}
                  h={200}
                  label="EX"
                  slot={pipe?.ex}
                  color={STAGE_COLORS.EX}
                />
                <SvgStage
                  x={200}
                  y={-100}
                  w={100}
                  h={200}
                  label="MEM"
                  slot={pipe?.mem}
                  color={STAGE_COLORS.MEM}
                />
                <SvgStage
                  x={350}
                  y={-100}
                  w={100}
                  h={200}
                  label="WB"
                  slot={pipe?.wb}
                  color={STAGE_COLORS.WB}
                />

                {Array.from({ length: addLatency }, (_, i) => (
                  <SvgStage
                    key={`add-${i}`}
                    x={-150 + 3 * i * addUnit + addShift}
                    y={-60}
                    w={2 * addUnit}
                    h={80}
                    label={`A${i}`}
                    slot={pipe?.add?.[i]}
                    color={STAGE_COLORS.A}
                    labelSize={22}
                    mnemonicSize={12}
                    showLabelWhenInactive={false}
                  />
                ))}
                {Array.from({ length: mulLatency }, (_, i) => (
                  <SvgStage
                    key={`mul-${i}`}
                    x={-150 + 3 * i * mulUnit + mulShift}
                    y={80}
                    w={2 * mulUnit}
                    h={80}
                    label={`M${i}`}
                    slot={pipe?.mul?.[i]}
                    color={STAGE_COLORS.M}
                    labelSize={22}
                    mnemonicSize={12}
                    showLabelWhenInactive={false}
                  />
                ))}
                <SvgStage
                  x={-100}
                  y={-330}
                  w={200}
                  h={120}
                  label="DIV"
                  slot={pipe?.div}
                  color={STAGE_COLORS.DIV}
                  labelSize={40}
                  mnemonicSize={20}
                />

                <text x={-50} y={180} textAnchor="middle" fontSize={26} fill="var(--muted)">
                  Multiplier
                </text>
                <text x={-75} y={-85} textAnchor="middle" fontSize={26} fill="var(--muted)">
                  FP Adder
                </text>
              </svg>
            </div>

            <h3 className="section-title">
              Ciclos <span className="hint">últimas {historyRows.length}</span>
            </h3>
            {historyRows.length === 0 ? (
              <div className="empty-state">
                Ejecutá el programa para ver la evolución de las etapas.
              </div>
            ) : (
              <div className="cycles-view" ref={cyclesRef}>
                <div className="cycles-inner" style={{ width: 96 + historyCols * CYCLE_CELL }}>
                  <div className="cycles-header">
                    <div className="cycles-corner">Instrucción</div>
                    <div
                      className="cycles-header-track"
                      style={{ width: historyCols * CYCLE_CELL }}
                    >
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
                          return (
                            <span
                              key={cellIndex}
                              className={`cycle-cell ${cell.cause ? 'cause' : ''}`}
                              style={{
                                left: (entry.startCycle - historyBase + cellIndex) * CYCLE_CELL + 1,
                                width: CYCLE_CELL - 2,
                                backgroundColor: color,
                                color: textOnStage(color),
                              }}
                              title={`Ciclo ${entry.startCycle + cellIndex + 1}: ${cell.stage}${
                                cell.cause ? ` (${cell.cause})` : ''
                              }`}
                            >
                              {cell.cause ? causeLabel(cell.cause) : cell.stage}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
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
      </div>
    </section>
  );
}
