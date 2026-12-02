import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_CONFIG, messageText, registerName } from '@webmips64/core';
import type { AsmError, Message } from '@webmips64/core';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { DEFAULT_PROGRAM } from './lib/defaultProgram';
import { EXAMPLES } from './lib/examples';
import { createSimClient } from './sim/client';
import type { EngineClient } from '@webmips64/core/client';

const CodeEditor = lazy(() =>
  import('./components/CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

type Tab = 'editor' | 'code' | 'machine' | 'terminal';
type MachineView = 'regs' | 'memory' | 'cycles' | 'stats';

const snapshotOptions = (withData: boolean, withHistory = false) => ({
  includeData: withData,
  includeHistory: withHistory,
});
const BATCH = 5_000;

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function statusLabel(snapshot: SnapshotView | null, messages?: Message[] | null): string {
  if (snapshot?.status === 'waiting_input') return 'Esperando entrada';
  if (snapshot?.status === 'halted') return 'Finalizado';
  const message = messages?.find((m) => !m.code.endsWith('_stall')) ?? messages?.[0];
  if (message) return messageText(message);
  return 'Listo';
}

function pcHex(pc: number | undefined): string {
  return `0x${(pc ?? 0).toString(16).padStart(8, '0')}`;
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value mono">{value}</span>
    </div>
  );
}

type StageSlotView = SnapshotView['pipeline']['if'];

function StageBox({
  label,
  slot,
  className,
}: {
  label: string;
  slot: StageSlotView | undefined;
  className: string;
}) {
  return (
    <div
      className={`pipe-box ${className} ${slot?.active ? 'active' : ''}`}
      title={slot?.active ? `${slot.mnemonic} @ 0x${slot.addr.toString(16)}` : label}
    >
      <span className="pipe-label">{label}</span>
      <span className="pipe-mnem mono">{slot?.active ? slot.mnemonic : '—'}</span>
    </div>
  );
}

function stageClass(stage: string): string {
  if (stage.startsWith('A')) return 'a';
  if (stage.startsWith('M')) return 'm';
  switch (stage) {
    case 'IF': return 'if';
    case 'ID': return 'id';
    case 'EX': return 'ex';
    case 'MEM': return 'mem';
    case 'WB': return 'wb';
    case 'DIV': return 'div';
    default: return 'none';
  }
}

function causeLabel(cause: string): string {
  switch (cause) {
    case 'branch_taken': return 'BTS';
    case 'branch_mispredicted': return 'BMS';
    case 'structural': return 'STR';
    default: return cause.toUpperCase();
  }
}

export function App() {
  const [source, setSource] = useState(DEFAULT_PROGRAM);
  const [snapshot, setSnapshot] = useState<SnapshotView | null>(null);
  const [program, setProgram] = useState<ProgramView | null>(null);
  const [errors, setErrors] = useState<AsmError[] | null>(null);
  const [tab, setTab] = useState<Tab>('editor');
  const [machineView, setMachineView] = useState<MachineView>('regs');
  const [onlyWritten, setOnlyWritten] = useState(true);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Iniciando…');
  const [input, setInput] = useState('');
  const [wrapLines, setWrapLines] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches,
  );

  const clientRef = useRef<EngineClient | null>(null);
  const stopRef = useRef(false);
  const codeListRef = useRef<HTMLDivElement>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement>(null);

  // La altura visible cambia con la barra de direcciones y el teclado virtual.
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      const height = viewport?.height ?? window.innerHeight;
      document.documentElement.style.setProperty('--app-height', `${height}px`);
    };
    update();
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    return () => {
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const refresh = useCallback(async (withData = false, withHistory = false): Promise<SnapshotView> => {
    const client = clientRef.current;
    if (!client) throw new Error('El motor no está listo.');
    const next = await client.call('snapshot', snapshotOptions(withData, withHistory));
    setSnapshot(next);
    if (next.status === 'waiting_input') setTab('terminal');
    return next;
  }, []);

  const refreshForView = useCallback(
    () => refresh(machineView === 'memory', machineView === 'cycles'),
    [machineView, refresh],
  );

  useEffect(() => {
    const canvas = screenCanvasRef.current;
    const screen = snapshot?.screen;
    if (!canvas || !screen || !screen.pixels) return;
    const width = screen.width || 50;
    const height = screen.height || 50;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;
    const binary = atob(screen.pixels);
    const image = context.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      image.data[i * 4] = binary.charCodeAt(i * 3);
      image.data[i * 4 + 1] = binary.charCodeAt(i * 3 + 1);
      image.data[i * 4 + 2] = binary.charCodeAt(i * 3 + 2);
      image.data[i * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [snapshot?.screen]);

  useEffect(() => {
    const client = createSimClient();
    clientRef.current = client;
    let active = true;

    (async () => {
      try {
        await client.call('boot', DEFAULT_CONFIG);
        const loaded = await client.call('load', DEFAULT_PROGRAM);
        if (!active) return;
        if (!loaded.ok) {
          setErrors(loaded.errors);
          setStatus('Error al ensamblar');
          setReady(true);
          return;
        }
        const nextProgram = await client.call('program');
        const next = await client.call('snapshot', snapshotOptions(false));
        if (!active) return;
        setProgram(nextProgram);
        setSnapshot(next);
        setStatus('Listo');
        setReady(true);
      } catch (error) {
        if (active) {
          setStatus(errorText(error));
          setReady(true);
        }
      }
    })();

    return () => {
      active = false;
      client.terminate();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, []);

  const assemble = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    setErrors(null);
    setStatus('Ensamblando…');
    try {
      const result = await client.call('load', source);
      if (!result.ok) {
        setErrors(result.errors);
        setStatus('Error de ensamblado');
        return;
      }
      setProgram(await client.call('program'));
      await refreshForView();
      setStatus('Ensamblado');
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running, source]);

  const loadExample = useCallback(async (file: string) => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    setErrors(null);
    setStatus(`Cargando ${file}.s…`);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}examples/${file}.s`);
      if (!response.ok) throw new Error(`No se pudo cargar ${file}.s`);
      const text = await response.text();
      setSource(text);
      const result = await client.call('load', text);
      if (!result.ok) {
        setErrors(result.errors);
        setStatus('Error de ensamblado');
        return;
      }
      setProgram(await client.call('program'));
      await refreshForView();
      setStatus(`Ejemplo: ${file}.s`);
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const stepOnce = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const result = await client.call('step');
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const stepMulti = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const result = await client.call('stepN', 5);
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const runEngine = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setRunning(true);
    stopRef.current = false;
    setStatus('Ejecutando…');
    try {
      const result = await client.run({
        batch: BATCH,
        shouldStop: () => stopRef.current,
      });
      const next = await client.call('snapshot', snapshotOptions(machineView === 'memory', machineView === 'cycles'));
      setSnapshot(next);
      if (next.screen.drawn) setTab('terminal');
      if (next.status === 'waiting_input') {
        setTab('terminal');
        setStatus('Esperando entrada');
      } else if (next.status === 'halted') {
        setStatus('Finalizado');
      } else if (result.stoppedBy === 'breakpoint') {
        setTab('code');
        setStatus('Breakpoint');
      } else if (result.stoppedBy === 'limit') {
        setStatus('Pausado');
      } else {
        setStatus('Listo');
      }
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setRunning(false);
    }
  }, [busy, machineView, running]);

  const stop = useCallback(() => {
    stopRef.current = true;
    setStatus('Deteniendo…');
  }, []);

  const reset = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      await client.call('reset', false);
      await refreshForView();
      setErrors(null);
      setStatus('Reset');
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const toggleBreakpoint = useCallback(async (address: number) => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      await client.call('toggleBreakpoint', address);
      await refreshForView();
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const sendInput = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy) return;
    const value = input;
    if (!value) return;
    try {
      const result = await client.call('sendInput', value);
      if (!result.ok) {
        setStatus(result.error ?? 'Entrada inválida');
        return;
      }
      setInput('');
      await runEngine();
    } catch (error) {
      setStatus(errorText(error));
    }
  }, [busy, input, runEngine]);

  useEffect(() => {
    if (tab !== 'machine') return;
    if (machineView !== 'memory' && machineView !== 'cycles') return;
    void refreshForView().catch((error) => setStatus(errorText(error)));
  }, [tab, machineView, refreshForView]);

  const disabled = !ready || busy;
  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );
  const codeLines = (program?.code ?? []).filter((line) => line.used);
  const historyRows = (snapshot?.history ?? []).slice(-60);
  const pipe = snapshot?.pipeline;
  const fpUnits = [
    ...(pipe?.add ?? []).map((slot, index) => ({
      key: `a${index}`,
      label: `A${index}`,
      slot,
      className: 'pipe-add',
    })),
    ...(pipe?.mul ?? []).map((slot, index) => ({
      key: `m${index}`,
      label: `M${index}`,
      slot,
      className: 'pipe-mul',
    })),
    { key: 'div', label: 'DIV', slot: pipe?.div, className: 'pipe-div' },
  ].filter((unit) => unit.slot?.active);

  useEffect(() => {
    if (tab !== 'code') return;
    const row = codeListRef.current?.querySelector<HTMLElement>('.code-row.pc');
    row?.scrollIntoView({ block: 'center' });
  }, [tab, snapshot?.pc, program]);

  return (
    <div className="app">
      <header className="appbar">
        <div className="brand">
          Web<span>MIPS64</span>
        </div>
        <div className="toolbar">
          <button onClick={stepOnce} disabled={disabled || running}>Paso</button>
          <button onClick={stepMulti} disabled={disabled || running}>+5</button>
          <button className="primary" onClick={runEngine} disabled={disabled || running}>
            Ejecutar
          </button>
          <button className="danger" onClick={stop} disabled={!running}>
            Detener
          </button>
        </div>
      </header>

      <div className="statusline">
        <span className={`status-pill ${snapshot?.status ?? 'idle'}`}>{status}</span>
        <span>{snapshot?.cycles ?? 0} ciclos</span>
        <span>{snapshot?.instructions ?? 0} instr.</span>
        <span className="mono">{pcHex(snapshot?.pc)}</span>
        {snapshot?.status === 'waiting_input' && (
          <button className="link" onClick={() => setTab('terminal')}>
            Ir a terminal
          </button>
        )}
      </div>

      <main className="content">
        {tab === 'editor' && (
          <section className="panel editor-panel">
            <div className="panel-head">
              <h2>Editor</h2>
              <button
                className={`chip ${wrapLines ? 'active' : ''}`}
                aria-pressed={wrapLines}
                onClick={() => setWrapLines((value) => !value)}
              >
                Ajustar líneas
              </button>
            </div>
            <Suspense fallback={<div className="editor-loading">Cargando editor…</div>}>
              <CodeEditor
                value={source}
                onChange={setSource}
                readOnly={running}
                wrap={wrapLines}
                errors={errors}
              />
            </Suspense>
            <div className="editor-actions">
              <button className="primary" onClick={assemble} disabled={disabled || running}>
                Ensamblar
              </button>
              <button onClick={reset} disabled={disabled || running}>
                Reset
              </button>
              <select
                className="example-select"
                aria-label="Cargar ejemplo"
                value=""
                disabled={disabled || running}
                onChange={(event) => {
                  const file = event.target.value;
                  event.target.value = '';
                  if (file) void loadExample(file);
                }}
              >
                <option value="">Ejemplos…</option>
                {EXAMPLES.map((example) => (
                  <option key={example.file} value={example.file}>
                    {example.label}
                  </option>
                ))}
              </select>
              <span className="muted small">
                {source.length} caracteres
              </span>
            </div>
            {errors && errors.length > 0 && (
              <div className="errors">
                <strong>Errores de ensamblado</strong>
                <ul>
                  {errors.map((error, index) => (
                    <li key={`${error.line}-${index}`}>
                      <span className="mono">L{error.line}</span> {error.code}: {error.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {tab === 'code' && (
          <section className="panel code-panel">
            <div className="panel-head">
              <h2>Código</h2>
              <span className="hint">{codeLines.length} instrucciones</span>
            </div>
            <div className="code-list" ref={codeListRef}>
              {codeLines.length === 0 ? (
                <div className="empty-state">Ensamblá un programa para ver el código.</div>
              ) : (
                codeLines.map((line) => {
                  const hasBreakpoint = snapshot?.breakpoints.includes(line.addr) ?? false;
                  const atPc = snapshot?.pc === line.addr;
                  return (
                    <div key={line.addr} className={`code-row ${atPc ? 'pc' : ''}`}>
                      <button
                        className={`code-bp ${hasBreakpoint ? 'active' : ''}`}
                        aria-label={`Alternar breakpoint en 0x${line.addr.toString(16)}`}
                        aria-pressed={hasBreakpoint}
                        disabled={running || busy}
                        onClick={() => void toggleBreakpoint(line.addr)}
                      >
                        ●
                      </button>
                      <span className="mono code-addr">
                        0x{line.addr.toString(16).padStart(4, '0')}
                      </span>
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
        )}

        {tab === 'machine' && (
          <section className="panel machine-panel">
            <div className="segmented" role="tablist" aria-label="Máquina">
              {(
                [
                  ['regs', 'Registros'],
                  ['memory', 'Memoria'],
                  ['cycles', 'Ciclos'],
                  ['stats', 'Stats'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={machineView === id}
                  className={machineView === id ? 'active' : ''}
                  onClick={() => setMachineView(id)}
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
                        onChange={(event) => setOnlyWritten(event.target.checked)}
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
                    <div className="pipe-row">
                      <StageBox label="IF" slot={pipe?.if} className="pipe-if" />
                      <StageBox label="ID" slot={pipe?.id} className="pipe-id" />
                      <StageBox label="EX" slot={pipe?.ex} className="pipe-ex" />
                      <StageBox label="MEM" slot={pipe?.mem} className="pipe-mem" />
                      <StageBox label="WB" slot={pipe?.wb} className="pipe-wb" />
                    </div>
                    {fpUnits.length > 0 && (
                      <div className="pipe-row pipe-fp-row">
                        {fpUnits.map((unit) => (
                          <StageBox
                            key={unit.key}
                            label={unit.label}
                            slot={unit.slot}
                            className={unit.className}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <h3 className="section-title">
                    Ciclos <span className="hint">últimas {historyRows.length}</span>
                  </h3>
                  {historyRows.length === 0 ? (
                    <div className="empty-state">
                      Ejecutá el programa para ver la evolución de las etapas.
                    </div>
                  ) : (
                    <div className="cycle-list">
                      {historyRows.map((entry, index) => (
                        <div
                          className="cycle-row"
                          key={`${entry.addr}-${entry.startCycle}-${index}`}
                        >
                          <div className="cycle-label">
                            <span className="mono" title={entry.mnemonic}>
                              {entry.mnemonic || `0x${entry.addr.toString(16)}`}
                            </span>
                            <span className="hint">c{entry.startCycle}</span>
                          </div>
                          <div className="cycle-cells">
                            {entry.cells.map((cell, cellIndex) => (
                              <span
                                key={cellIndex}
                                className={`cycle-cell stage-${stageClass(cell.stage)} ${
                                  cell.cause ? 'cause' : ''
                                }`}
                                title={`Ciclo ${entry.startCycle + cellIndex}: ${cell.stage}${
                                  cell.cause ? ` (${cell.cause})` : ''
                                }`}
                              >
                                {cell.cause ? causeLabel(cell.cause) : cell.stage}
                              </span>
                            ))}
                          </div>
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
                      value={
                        snapshot && snapshot.instructions > 0
                          ? snapshot.stats.cpi.toFixed(3)
                          : '—'
                      }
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
                    <Stat
                      label="Mispredicción"
                      value={snapshot?.stats.branchMispredictionStalls ?? 0}
                    />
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
        )}

        {tab === 'terminal' && (
          <section className="panel terminal-panel">
            <div className="panel-head">
              <h2>Terminal</h2>
              <span className="hint">{snapshot?.screen.drawn ? 'gráficos' : 'texto'}</span>
            </div>
            {(!snapshot?.screen.drawn || (snapshot?.terminal ?? '').trim().length > 0) && (
              <pre className="terminal-output">
                {snapshot?.terminal || 'Sin salida todavía.'}
              </pre>
            )}
            {snapshot?.screen.drawn && (
              <div
                className={`terminal-graphics ${
                  (snapshot.terminal ?? '').trim().length === 0 ? 'graphics-only' : ''
                }`}
              >
                <span className="hint">Pantalla gráfica 50×50</span>
                <canvas
                  ref={screenCanvasRef}
                  className="pixel-canvas"
                  width={50}
                  height={50}
                  aria-label="Pantalla gráfica de la terminal"
                />
              </div>
            )}
            {snapshot?.status === 'waiting_input' && (
              <form
                className="terminal-input"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendInput();
                }}
              >
                <label htmlFor="terminal-value">
                  {snapshot.inputKind === 'char' ? 'Carácter' : 'Valor'}
                </label>
                <input
                  id="terminal-value"
                  autoFocus
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  maxLength={snapshot.inputKind === 'char' ? 1 : 64}
                  inputMode={snapshot.inputKind === 'char' ? 'text' : 'decimal'}
                  autoCapitalize="off"
                  autoCorrect="off"
                />
                <button className="primary" type="submit" disabled={!input}>
                  Enviar
                </button>
              </form>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Vistas">
        {(
          [
            ['editor', 'Editor'],
            ['code', 'Código'],
            ['machine', 'Máquina'],
            ['terminal', 'Terminal'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
