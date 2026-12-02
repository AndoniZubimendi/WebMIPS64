import type { AsmError, Config, Message } from '@webmips64/core';
import {
  CONFIG_LIMITS,
  DEFAULT_CONFIG,
  messageText,
  registerName,
  sanitizeConfig,
  validateConfig,
} from '@webmips64/core';
import type { EngineClient } from '@webmips64/core/client';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PROGRAM } from './lib/defaultProgram';
import { EXAMPLES } from './lib/examples';
import { createSimClient } from './sim/client';

const CodeEditor = lazy(() =>
  import('./components/CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

type Tab = 'editor' | 'code' | 'machine' | 'events' | 'terminal';
type MachineView = 'regs' | 'memory' | 'cycles' | 'stats';
type EventFilter = 'all' | 'stalls' | 'errors';
type LeftView = 'editor' | 'code';
type SideView = 'terminal' | 'events';
type LayoutMode = 'mobile' | 'tablet' | 'wide';

interface UiState {
  tab?: Tab;
  leftView?: LeftView;
  sideView?: SideView;
  machineView?: MachineView;
  wrapLines?: boolean;
}

const snapshotOptions = (withData: boolean, withHistory = false) => ({
  includeData: withData,
  includeHistory: withHistory,
});
const BATCH = 5_000;
const CYCLE_CELL = 34;
const UI_STORAGE_KEY = 'webmips.ui.v1';
const SETTINGS_STORAGE_KEY = 'webmips.settings.v1';

type ThemeMode = 'system' | 'light' | 'dark';

interface AppSettings {
  config: Config;
  stepCount: number;
  snapshotCap: number;
  theme: ThemeMode;
  editorFontSize: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  config: { ...DEFAULT_CONFIG },
  stepCount: 5,
  snapshotCap: 10_000,
  theme: 'system',
  editorFontSize: 14,
};

function integerIn(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === 'number' ? Math.trunc(value) : Number.NaN;
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function readSettings(): AppSettings {
  const defaults: AppSettings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_CONFIG } };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const theme: ThemeMode =
      parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'system';
    return {
      config: sanitizeConfig({ ...DEFAULT_CONFIG, ...(parsed.config ?? {}) }),
      stepCount: integerIn(parsed.stepCount, 1, 1_000, defaults.stepCount),
      snapshotCap: integerIn(parsed.snapshotCap, 100, 50_000, defaults.snapshotCap),
      theme,
      editorFontSize: integerIn(parsed.editorFontSize, 11, 24, defaults.editorFontSize),
    };
  } catch {
    return defaults;
  }
}

function readUiState(): UiState {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(UI_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as UiState) : {};
  } catch {
    return {};
  }
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);

  return matches;
}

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

// Colores originales de WinMIPS64/QtMips64.
const STAGE_COLORS = {
  IF: '#ffff00',
  ID: '#00ffff',
  EX: '#ff0000',
  MEM: '#00ff00',
  WB: '#ff00ff',
  A: '#008000',
  M: '#008080',
  DIV: '#808000',
} as const;

function stageColor(stage: string): string {
  if (stage.startsWith('A')) return STAGE_COLORS.A;
  if (stage.startsWith('M')) return STAGE_COLORS.M;
  return STAGE_COLORS[stage as keyof typeof STAGE_COLORS] ?? '#808080';
}

function textOnStage(color: string): string {
  return color === STAGE_COLORS.A || color === STAGE_COLORS.M || color === STAGE_COLORS.DIV
    ? '#ffffff'
    : '#000000';
}

function SvgStage({
  x,
  y,
  w,
  h,
  label,
  slot,
  color,
  labelSize = 48,
  mnemonicSize = 28,
  showLabelWhenInactive = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  slot: StageSlotView | undefined;
  color: string;
  labelSize?: number;
  mnemonicSize?: number;
  showLabelWhenInactive?: boolean;
}) {
  const active = Boolean(slot?.active);
  const fill = active ? color : 'var(--panel)';
  const text = active ? textOnStage(color) : 'var(--muted)';
  const showLabel = active || showLabelWhenInactive;
  return (
    <g>
      <title>{active ? `${label}: ${slot?.mnemonic} @ 0x${slot?.addr.toString(16)}` : label}</title>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={fill}
        stroke="var(--border)"
        strokeWidth={4}
      />
      {showLabel && (
        <text
          x={x + w / 2}
          y={y + h / 2 - 8}
          textAnchor="middle"
          fontSize={labelSize}
          fontWeight={700}
          fill={text}
        >
          {label}
        </text>
      )}
      <text
        x={x + w / 2}
        y={y + h / 2 + mnemonicSize + 4}
        textAnchor="middle"
        fontSize={mnemonicSize}
        fill={text}
      >
        {active ? (slot?.mnemonic ?? '') : ''}
      </text>
    </g>
  );
}

function causeLabel(cause: string): string {
  switch (cause) {
    case 'branch_taken':
      return 'BTS';
    case 'branch_mispredicted':
      return 'BMS';
    case 'structural':
      return 'STR';
    default:
      return cause.toUpperCase();
  }
}

function isStallEvent(code: string): boolean {
  return code.endsWith('_stall');
}

function isErrorEvent(code: string): boolean {
  return [
    'no_such_code_memory',
    'integer_overflow',
    'divide_by_zero',
    'uninitialized_memory',
    'no_such_data_memory',
    'data_misaligned',
    'unpredictable_delay_slot',
    'unpredictable_division',
  ].includes(code);
}

function eventLabel(code: string): string {
  switch (code) {
    case 'raw_stall':
      return 'RAW';
    case 'waw_stall':
      return 'WAW';
    case 'war_stall':
      return 'WAR';
    case 'structural_stall':
      return 'Estructural';
    case 'branch_taken_stall':
      return 'BTS';
    case 'branch_mispredicted_stall':
      return 'BMS';
    case 'no_such_code_memory':
      return 'Error de código';
    case 'integer_overflow':
      return 'Overflow';
    case 'divide_by_zero':
      return 'División FP por 0';
    case 'uninitialized_memory':
      return 'Memoria sin inicializar';
    case 'no_such_data_memory':
      return 'Dirección de datos inválida';
    case 'data_misaligned':
      return 'Acceso desalineado';
    case 'unpredictable_delay_slot':
      return 'Delay slot impredecible';
    case 'unpredictable_division':
      return 'División entera por 0';
    case 'waiting_input':
      return 'Esperando entrada';
    default:
      return code;
  }
}

export function App() {
  const [initialUi] = useState(readUiState);
  const [source, setSource] = useState(DEFAULT_PROGRAM);
  const [snapshot, setSnapshot] = useState<SnapshotView | null>(null);
  const [program, setProgram] = useState<ProgramView | null>(null);
  const [errors, setErrors] = useState<AsmError[] | null>(null);
  const [tab, setTab] = useState<Tab>(initialUi.tab ?? 'editor');
  const [leftView, setLeftView] = useState<LeftView>(initialUi.leftView ?? 'editor');
  const [sideView, setSideView] = useState<SideView>(initialUi.sideView ?? 'terminal');
  const [machineView, setMachineView] = useState<MachineView>(initialUi.machineView ?? 'regs');
  const [onlyWritten, setOnlyWritten] = useState(true);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Iniciando…');
  const [input, setInput] = useState('');
  const [wrapLines, setWrapLines] = useState(
    () =>
      initialUi.wrapLines ??
      (typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches),
  );
  const [settings, setSettings] = useState<AppSettings>(readSettings);
  const [settingsDraft, setSettingsDraft] = useState<AppSettings>(settings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const bootSettingsRef = useRef(settings);

  const wide = useMediaQuery('(min-width: 1200px)');
  const desktop = useMediaQuery('(min-width: 900px)');
  const layout: LayoutMode = wide ? 'wide' : desktop ? 'tablet' : 'mobile';

  const clientRef = useRef<EngineClient | null>(null);
  const stopRef = useRef(false);
  const codeListRef = useRef<HTMLDivElement>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement>(null);
  const cyclesRef = useRef<HTMLDivElement>(null);
  const eventsRef = useRef<HTMLDivElement>(null);
  const terminalInputRef = useRef<HTMLInputElement>(null);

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

  // Recordar las vistas y preferencias de layout entre sesiones.
  useEffect(() => {
    try {
      window.localStorage.setItem(
        UI_STORAGE_KEY,
        JSON.stringify({ tab, leftView, sideView, machineView, wrapLines }),
      );
    } catch {
      // localStorage puede no estar disponible (modo privado, cuota, etc.).
    }
  }, [tab, leftView, sideView, machineView, wrapLines]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorar fallos de persistencia.
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.style.setProperty('--editor-font-size', `${settings.editorFontSize}px`);
  }, [settings.editorFontSize, settings.theme]);

  const refresh = useCallback(
    async (withData = false, withHistory = false): Promise<SnapshotView> => {
      const client = clientRef.current;
      if (!client) throw new Error('El motor no está listo.');
      const next = await client.call('snapshot', snapshotOptions(withData, withHistory));
      setSnapshot(next);
      return next;
    },
    [],
  );

  // Al esperar entrada, llevar al usuario a la terminal correspondiente.
  useEffect(() => {
    if (snapshot?.status !== 'waiting_input') return;
    if (desktop) setSideView('terminal');
    else setTab('terminal');
  }, [desktop, snapshot?.status]);

  // Enfocar el campo cuando la terminal está esperando entrada.
  useEffect(() => {
    if (snapshot?.status !== 'waiting_input') return;
    terminalInputRef.current?.focus();
  }, [snapshot?.status]);

  const refreshForView = useCallback(
    () => refresh(machineView === 'memory', machineView === 'cycles'),
    [machineView, refresh],
  );

  useEffect(() => {
    const canvas = screenCanvasRef.current;
    const screen = snapshot?.screen;
    if (!canvas || !screen?.pixels) return;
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
        const boot = bootSettingsRef.current;
        await client.call('boot', boot.config);
        await client.call('setSnapshotCap', boot.snapshotCap);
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

  const loadExample = useCallback(
    async (file: string) => {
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
    },
    [busy, refreshForView, running],
  );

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
      const result = await client.call('stepN', settings.stepCount);
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running, settings.stepCount]);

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
      const next = await client.call(
        'snapshot',
        snapshotOptions(machineView === 'memory', machineView === 'cycles'),
      );
      setSnapshot(next);
      if (next.screen.drawn) {
        if (desktop) setSideView('terminal');
        else setTab('terminal');
      }
      if (next.status === 'waiting_input') {
        if (desktop) setSideView('terminal');
        else setTab('terminal');
        setStatus('Esperando entrada');
      } else if (next.status === 'halted') {
        setStatus('Finalizado');
      } else if (result.stoppedBy === 'breakpoint') {
        if (desktop) setLeftView('code');
        else setTab('code');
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
  }, [busy, desktop, machineView, running]);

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

  const openSettings = useCallback(() => {
    setSettingsDraft(settings);
    setSettingsError(null);
    setSettingsOpen(true);
  }, [settings]);

  const updateDraftConfig = useCallback((patch: Partial<Config>) => {
    setSettingsDraft((draft) => ({
      ...draft,
      config: { ...draft.config, ...patch },
    }));
  }, []);

  const resetSettingsDraft = useCallback(() => {
    setSettingsDraft({ ...DEFAULT_SETTINGS, config: { ...DEFAULT_CONFIG } });
    setSettingsError(null);
  }, []);

  const applySettings = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    setSettingsError(null);
    setStatus('Aplicando ajustes…');
    try {
      const next: AppSettings = {
        config: { ...settingsDraft.config },
        stepCount: integerIn(settingsDraft.stepCount, 1, 1_000, DEFAULT_SETTINGS.stepCount),
        snapshotCap: integerIn(
          settingsDraft.snapshotCap,
          100,
          50_000,
          DEFAULT_SETTINGS.snapshotCap,
        ),
        theme: settingsDraft.theme,
        editorFontSize: integerIn(
          settingsDraft.editorFontSize,
          11,
          24,
          DEFAULT_SETTINGS.editorFontSize,
        ),
      };
      const invalid = validateConfig(next.config);
      if (invalid) {
        setSettingsError(invalid);
        setStatus('Configuración inválida');
        return;
      }
      const configured = await client.call('setConfig', next.config);
      if (!configured.ok) {
        setSettingsError(configured.error ?? 'Configuración inválida');
        setStatus('Configuración inválida');
        return;
      }
      await client.call('setSnapshotCap', next.snapshotCap);
      const loaded = await client.call('load', source);
      if (!loaded.ok) {
        setErrors(loaded.errors);
        setStatus('Error de ensamblado');
      } else {
        setErrors(null);
        setProgram(await client.call('program'));
        const snap = await client.call(
          'snapshot',
          snapshotOptions(machineView === 'memory', machineView === 'cycles'),
        );
        setSnapshot(snap);
        setStatus('Ajustes aplicados');
      }
      setSettings(next);
      setSettingsOpen(false);
    } catch (error) {
      setSettingsError(errorText(error));
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, machineView, running, settingsDraft, source]);

  const toggleBreakpoint = useCallback(
    async (address: number) => {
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
    },
    [busy, refreshForView, running],
  );

  const stepBack = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const next = await client.call('stepBack');
      setSnapshot(next);
      setStatus(`Ciclo ${next.timeTravel.cycle}`);
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, running]);

  const stepForward = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const next = await client.call('stepForward');
      setSnapshot(next);
      setStatus(`Ciclo ${next.timeTravel.cycle}`);
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, running]);

  const goToSnapshot = useCallback(
    async (index: number) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      try {
        const next = await client.call('goToSnapshot', index);
        setSnapshot(next);
        setStatus(`Ciclo ${next.timeTravel.cycle}`);
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, running],
  );

  const goToCycle = useCallback(
    async (cycle: number) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      try {
        const next = await client.call('goToCycle', cycle);
        setSnapshot(next);
        setStatus(
          next.timeTravel.cycle === cycle ? `Ciclo ${cycle}` : `Ciclo ${cycle} fuera del historial`,
        );
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, running],
  );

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
    if (!ready) return;
    if (!desktop && tab !== 'machine') return;
    if (machineView !== 'memory' && machineView !== 'cycles') return;
    void refreshForView().catch((error) => setStatus(errorText(error)));
  }, [desktop, machineView, ready, refreshForView, tab]);

  const disabled = !ready || busy;
  const showEditor = desktop ? leftView === 'editor' : tab === 'editor';
  const showCode = desktop ? leftView === 'code' : tab === 'code';
  const showMachine = desktop || tab === 'machine';
  const showEvents = desktop ? sideView === 'events' : tab === 'events';
  const showTerminal = desktop ? sideView === 'terminal' : tab === 'terminal';
  const showCycles = showMachine && machineView === 'cycles';
  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );
  const codeLines = (program?.code ?? []).filter((line) => line.used);
  const visibleEvents = (snapshot?.eventLog ?? []).filter((event) => {
    if (eventFilter === 'stalls') return isStallEvent(event.code);
    if (eventFilter === 'errors') return isErrorEvent(event.code);
    return true;
  });
  const timeTravel = snapshot?.timeTravel;
  const canStepBack = (timeTravel?.position ?? 0) > 0;
  const canStepForward = timeTravel !== undefined && timeTravel.position + 1 < timeTravel.length;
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scrollear cuando cambia el PC o el programa.
  useEffect(() => {
    if (!showCode) return;
    const row = codeListRef.current?.querySelector<HTMLElement>('.code-row.pc');
    row?.scrollIntoView({ block: 'center' });
  }, [showCode, snapshot?.pc, program]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-scrollear al final al cambiar de layout o vista.
  useEffect(() => {
    if (!showCycles) return;
    const element = cyclesRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, [layout, showCycles]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: seguir el final de la bitácora al llegar eventos nuevos.
  useEffect(() => {
    if (!showEvents) return;
    const element = eventsRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [showEvents, visibleEvents.length]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen]);

  return (
    <div className="app">
      <header className="appbar">
        <div className="brand">
          Web<span>MIPS64</span>
        </div>
        <div className="toolbar">
          <button type="button" onClick={stepOnce} disabled={disabled || running}>
            Paso
          </button>
          <button type="button" onClick={stepMulti} disabled={disabled || running}>
            +{settings.stepCount}
          </button>
          <button
            type="button"
            className="primary"
            onClick={runEngine}
            disabled={disabled || running}
          >
            Ejecutar
          </button>
          <button type="button" className="danger" onClick={stop} disabled={!running}>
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
          <button type="button" className="link" onClick={() => setTab('terminal')}>
            Ir a terminal
          </button>
        )}
      </div>

      <div className="timeline">
        <button
          type="button"
          className="link"
          aria-label="Ciclo anterior"
          disabled={!canStepBack || busy || running}
          onClick={() => void stepBack()}
        >
          ◀
        </button>
        <input
          type="range"
          min={0}
          max={Math.max(0, (timeTravel?.length ?? 1) - 1)}
          value={timeTravel?.position ?? 0}
          disabled={!timeTravel || timeTravel.length <= 1 || busy || running}
          aria-label="Posición en el historial"
          onChange={(event) => void goToSnapshot(Number(event.target.value))}
        />
        <button
          type="button"
          className="link"
          aria-label="Ciclo siguiente"
          disabled={!canStepForward || busy || running}
          onClick={() => void stepForward()}
        >
          ▶
        </button>
        <span className="hint">
          {timeTravel ? `Ciclo ${timeTravel.cycle}/${timeTravel.lastCycle}` : 'Sin historial'}
        </span>
      </div>

      <main className={`content ${desktop ? `desktop layout-${layout}` : ''}`}>
        {desktop && (
          <div className="desktop-viewbar" role="toolbar" aria-label="Vistas de escritorio">
            <fieldset className="viewbar-group viewbar-program" aria-label="Vista del programa">
              <span className="viewbar-label">Programa</span>
              <button
                type="button"
                className={leftView === 'editor' ? 'active' : ''}
                aria-pressed={leftView === 'editor'}
                onClick={() => setLeftView('editor')}
              >
                Editor
              </button>
              <button
                type="button"
                className={leftView === 'code' ? 'active' : ''}
                aria-pressed={leftView === 'code'}
                onClick={() => setLeftView('code')}
              >
                Código
              </button>
            </fieldset>
            <fieldset className="viewbar-group viewbar-output" aria-label="Vista de salida">
              <span className="viewbar-label">Salida</span>
              <button
                type="button"
                className={sideView === 'terminal' ? 'active' : ''}
                aria-pressed={sideView === 'terminal'}
                onClick={() => setSideView('terminal')}
              >
                Terminal
              </button>
              <button
                type="button"
                className={sideView === 'events' ? 'active' : ''}
                aria-pressed={sideView === 'events'}
                onClick={() => setSideView('events')}
              >
                Eventos
              </button>
            </fieldset>
            <button
              type="button"
              className="viewbar-settings"
              aria-label="Ajustes"
              title="Ajustes"
              onClick={openSettings}
            >
              ⚙ Ajustes
            </button>
          </div>
        )}

        {showEditor && (
          <section className="panel editor-panel">
            <div className="panel-head">
              <h2>Editor</h2>
              <button
                type="button"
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
              <button
                type="button"
                className="primary"
                onClick={assemble}
                disabled={disabled || running}
              >
                Ensamblar
              </button>
              <button type="button" onClick={reset} disabled={disabled || running}>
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
              <span className="muted small">{source.length} caracteres</span>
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

        {showCode && (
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
                        type="button"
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

        {showMachine && (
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
                  type="button"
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
                      <div
                        className="cycles-inner"
                        style={{ width: 96 + historyCols * CYCLE_CELL }}
                      >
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
                          <div
                            className="cycles-row"
                            key={`${entry.addr}-${entry.startCycle}-${index}`}
                          >
                            <div className="cycles-label">
                              <span className="mono" title={entry.mnemonic}>
                                {entry.mnemonic || `0x${entry.addr.toString(16)}`}
                              </span>
                            </div>
                            <div
                              className="cycles-track"
                              style={{ width: historyCols * CYCLE_CELL }}
                            >
                              {entry.cells.map((cell, cellIndex) => {
                                if (!cell.stage) return null;
                                const color = stageColor(cell.stage);
                                return (
                                  <span
                                    key={cellIndex}
                                    className={`cycle-cell ${cell.cause ? 'cause' : ''}`}
                                    style={{
                                      left:
                                        (entry.startCycle - historyBase + cellIndex) * CYCLE_CELL +
                                        1,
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
                      value={
                        snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—'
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

        {showEvents && (
          <section className="panel events-panel">
            <div className="panel-head">
              <h2>Eventos</h2>
              <span className="hint">{visibleEvents.length} eventos</span>
            </div>
            <div className="events-filter">
              {(
                [
                  ['all', 'Todo'],
                  ['stalls', 'Atascos'],
                  ['errors', 'Errores'],
                ] as const
              ).map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  className={eventFilter === id ? 'active' : ''}
                  onClick={() => setEventFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {visibleEvents.length === 0 ? (
              <div className="empty-state">Todavía no hay eventos.</div>
            ) : (
              <div className="event-list" ref={eventsRef}>
                {visibleEvents.map((event, index) => {
                  const color = event.stage ? stageColor(event.stage) : undefined;
                  return (
                    <button
                      type="button"
                      key={`${event.cycle}-${event.code}-${index}`}
                      className="event-row"
                      title={`Ir al ciclo ${event.cycle}`}
                      onClick={() => void goToCycle(event.cycle)}
                    >
                      <span className="event-cycle">c{event.cycle}</span>
                      <span
                        className={`event-kind ${
                          isErrorEvent(event.code)
                            ? 'error'
                            : isStallEvent(event.code)
                              ? 'stall'
                              : ''
                        }`}
                      >
                        {eventLabel(event.code)}
                      </span>
                      {event.stage ? (
                        <span
                          className="event-stage"
                          style={{
                            backgroundColor: color,
                            color: color ? textOnStage(color) : undefined,
                          }}
                        >
                          {event.stage}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="event-reg">{event.reg ?? ''}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {showTerminal && (
          <section className="panel terminal-panel">
            <div className="panel-head">
              <h2>Terminal</h2>
              <span className="hint">{snapshot?.screen.drawn ? 'gráficos' : 'texto'}</span>
            </div>
            {(!snapshot?.screen.drawn || (snapshot?.terminal ?? '').trim().length > 0) && (
              <pre className="terminal-output">{snapshot?.terminal || 'Sin salida todavía.'}</pre>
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
                  ref={terminalInputRef}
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

      {!desktop && (
        <nav className="bottom-nav" aria-label="Vistas">
          {(
            [
              ['editor', 'Editor'],
              ['code', 'Código'],
              ['machine', 'Máquina'],
              ['events', 'Eventos'],
              ['terminal', 'Terminal'],
            ] as const
          ).map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={tab === id ? 'active' : ''}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className={settingsOpen ? 'active' : ''}
            aria-haspopup="dialog"
            onClick={openSettings}
          >
            Ajustes
          </button>
        </nav>
      )}

      {settingsOpen && (
        // biome-ignore lint/a11y/noStaticElementInteractions: el backdrop solo cierra al hacer click fuera del diálogo.
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <div
            className="settings-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            <div className="settings-head">
              <h2 id="settings-title">Ajustes</h2>
              <button
                type="button"
                className="settings-close"
                aria-label="Cerrar ajustes"
                onClick={() => setSettingsOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="settings-body">
              <section className="settings-section">
                <h3>Arquitectura</h3>
                <label className="settings-toggle">
                  <span>
                    <strong>Forwarding</strong>
                    <small>Adelantamiento de resultados entre etapas.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.config.forwarding}
                    onChange={(event) => updateDraftConfig({ forwarding: event.target.checked })}
                  />
                </label>
                <label className="settings-toggle">
                  <span>
                    <strong>Delay slot</strong>
                    <small>Ejecuta la instrucción siguiente a un salto.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.config.delaySlot}
                    onChange={(event) =>
                      updateDraftConfig({
                        delaySlot: event.target.checked,
                        btb: event.target.checked ? false : settingsDraft.config.btb,
                      })
                    }
                  />
                </label>
                <label className="settings-toggle">
                  <span>
                    <strong>BTB</strong>
                    <small>Branch Target Buffer con predicción de saltos.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.config.btb}
                    disabled={settingsDraft.config.delaySlot}
                    onChange={(event) => updateDraftConfig({ btb: event.target.checked })}
                  />
                </label>
                {settingsDraft.config.delaySlot && (
                  <p className="hint">Delay slot y BTB son mutuamente excluyentes.</p>
                )}
              </section>

              <section className="settings-section">
                <h3>Unidades y memoria</h3>
                <div className="settings-grid">
                  <label className="settings-field">
                    <span>Latencia ADD</span>
                    <input
                      type="number"
                      min={CONFIG_LIMITS.addLatency[0]}
                      max={CONFIG_LIMITS.addLatency[1]}
                      value={settingsDraft.config.addLatency}
                      onChange={(event) => {
                        if (event.target.value !== '') {
                          updateDraftConfig({ addLatency: Number(event.target.value) });
                        }
                      }}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Latencia MUL</span>
                    <input
                      type="number"
                      min={CONFIG_LIMITS.mulLatency[0]}
                      max={CONFIG_LIMITS.mulLatency[1]}
                      value={settingsDraft.config.mulLatency}
                      onChange={(event) => {
                        if (event.target.value !== '') {
                          updateDraftConfig({ mulLatency: Number(event.target.value) });
                        }
                      }}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Latencia DIV</span>
                    <input
                      type="number"
                      min={CONFIG_LIMITS.divLatency[0]}
                      max={CONFIG_LIMITS.divLatency[1]}
                      value={settingsDraft.config.divLatency}
                      onChange={(event) => {
                        if (event.target.value !== '') {
                          updateDraftConfig({ divLatency: Number(event.target.value) });
                        }
                      }}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Memoria de código</span>
                    <select
                      value={settingsDraft.config.codeBits}
                      onChange={(event) =>
                        updateDraftConfig({ codeBits: Number(event.target.value) })
                      }
                    >
                      {Array.from(
                        {
                          length: CONFIG_LIMITS.codeBits[1] - CONFIG_LIMITS.codeBits[0] + 1,
                        },
                        (_, index) => CONFIG_LIMITS.codeBits[0] + index,
                      ).map((bits) => (
                        <option key={bits} value={bits}>
                          {2 ** bits} B ({bits} bits)
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="settings-field">
                    <span>Memoria de datos</span>
                    <select
                      value={settingsDraft.config.dataBits}
                      onChange={(event) =>
                        updateDraftConfig({ dataBits: Number(event.target.value) })
                      }
                    >
                      {Array.from(
                        {
                          length: CONFIG_LIMITS.dataBits[1] - CONFIG_LIMITS.dataBits[0] + 1,
                        },
                        (_, index) => CONFIG_LIMITS.dataBits[0] + index,
                      ).map((bits) => (
                        <option key={bits} value={bits}>
                          {2 ** bits} B ({bits} bits)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>

              <section className="settings-section">
                <h3>Ejecución</h3>
                <div className="settings-grid">
                  <label className="settings-field">
                    <span>Instrucciones por «+N»</span>
                    <input
                      type="number"
                      min={1}
                      max={1_000}
                      value={settingsDraft.stepCount}
                      onChange={(event) => {
                        if (event.target.value !== '') {
                          setSettingsDraft((draft) => ({
                            ...draft,
                            stepCount: Number(event.target.value),
                          }));
                        }
                      }}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Límite de snapshots</span>
                    <input
                      type="number"
                      min={100}
                      max={50_000}
                      step={100}
                      value={settingsDraft.snapshotCap}
                      onChange={(event) => {
                        if (event.target.value !== '') {
                          setSettingsDraft((draft) => ({
                            ...draft,
                            snapshotCap: Number(event.target.value),
                          }));
                        }
                      }}
                    />
                  </label>
                </div>
                <p className="hint">
                  La máquina del tiempo guarda un snapshot por ciclo. En equipos con poca memoria
                  conviene bajarlo a 1.000–2.000.
                </p>
              </section>

              <section className="settings-section">
                <h3>Apariencia</h3>
                <div className="settings-grid">
                  <label className="settings-field">
                    <span>Tema</span>
                    <select
                      value={settingsDraft.theme}
                      onChange={(event) =>
                        setSettingsDraft((draft) => ({
                          ...draft,
                          theme: event.target.value as ThemeMode,
                        }))
                      }
                    >
                      <option value="system">Sistema</option>
                      <option value="light">Claro</option>
                      <option value="dark">Oscuro</option>
                    </select>
                  </label>
                  <label className="settings-field">
                    <span>Fuente del editor (px)</span>
                    <input
                      type="number"
                      min={11}
                      max={24}
                      value={settingsDraft.editorFontSize}
                      onChange={(event) => {
                        if (event.target.value !== '') {
                          setSettingsDraft((draft) => ({
                            ...draft,
                            editorFontSize: Number(event.target.value),
                          }));
                        }
                      }}
                    />
                  </label>
                </div>
              </section>
            </div>

            {settingsError && <p className="settings-error">{settingsError}</p>}

            <div className="settings-actions">
              <button type="button" onClick={resetSettingsDraft} disabled={busy || running}>
                Restablecer
              </button>
              <span className="hint settings-note">
                Al aplicar se reensambla el programa y se reinicia la ejecución.
              </span>
              <button
                type="button"
                className="primary"
                onClick={() => void applySettings()}
                disabled={busy || running}
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
