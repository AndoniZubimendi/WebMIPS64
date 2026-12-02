import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_CONFIG, messageText, registerName } from '@webmips64/core';
import type { AsmError, Message } from '@webmips64/core';
import type { SnapshotView } from '@webmips64/core/view';
import { DEFAULT_PROGRAM } from './lib/defaultProgram';
import { createSimClient } from './sim/client';
import type { EngineClient } from '@webmips64/core/client';

const CodeEditor = lazy(() =>
  import('./components/CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

type Tab = 'editor' | 'machine' | 'terminal';
type MachineView = 'regs' | 'memory' | 'stats';

const snapshotOptions = (withData: boolean) => ({
  includeData: withData,
  includeHistory: false,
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

export function App() {
  const [source, setSource] = useState(DEFAULT_PROGRAM);
  const [snapshot, setSnapshot] = useState<SnapshotView | null>(null);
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

  const refresh = useCallback(async (withData = false): Promise<SnapshotView> => {
    const client = clientRef.current;
    if (!client) throw new Error('El motor no está listo.');
    const next = await client.call('snapshot', snapshotOptions(withData));
    setSnapshot(next);
    if (next.status === 'waiting_input') setTab('terminal');
    return next;
  }, []);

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
        const next = await client.call('snapshot', snapshotOptions(false));
        if (!active) return;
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
      await refresh(machineView === 'memory');
      setStatus('Ensamblado');
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, machineView, running, refresh, source]);

  const stepOnce = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const result = await client.call('step');
      const next = await refresh(machineView === 'memory');
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, machineView, running, refresh]);

  const stepMulti = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const result = await client.call('stepN', 5);
      const next = await refresh(machineView === 'memory');
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, machineView, running, refresh]);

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
      const next = await client.call('snapshot', snapshotOptions(machineView === 'memory'));
      setSnapshot(next);
      if (next.status === 'waiting_input') {
        setTab('terminal');
        setStatus('Esperando entrada');
      } else if (next.status === 'halted') {
        setStatus('Finalizado');
      } else if (result.stoppedBy === 'breakpoint') {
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
      await refresh(machineView === 'memory');
      setErrors(null);
      setStatus('Reset');
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, machineView, running, refresh]);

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
    if (tab !== 'machine' || machineView !== 'memory') return;
    void refresh(true).catch((error) => setStatus(errorText(error)));
  }, [tab, machineView, refresh]);

  const disabled = !ready || busy;
  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );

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

        {tab === 'machine' && (
          <section className="panel machine-panel">
            <div className="segmented" role="tablist" aria-label="Máquina">
              {(
                [
                  ['regs', 'Registros'],
                  ['memory', 'Memoria'],
                  ['stats', 'Estadísticas'],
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
            <pre className="terminal-output">{snapshot?.terminal || 'Sin salida todavía.'}</pre>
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
