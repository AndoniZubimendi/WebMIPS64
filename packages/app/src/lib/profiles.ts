import type {
  EventFilter,
  LeftView,
  MachineView,
  RegisterTab,
  SideView,
  Tab,
  UsageMode,
} from './ui';

export interface ModeUiState {
  tab: Tab;
  leftView: LeftView;
  sideView: SideView;
  machineView: MachineView;
  eventFilter: EventFilter;
}

export interface UiStateV2 {
  version: 2;
  mode: UsageMode;
  modes: Record<UsageMode, ModeUiState>;
  registerTab: RegisterTab;
  onlyUsedRegisters: boolean;
  wrapLines: boolean;
}

export const UI_STORAGE_KEY = 'webmips.ui.v2';
export const LEGACY_UI_STORAGE_KEY = 'webmips.ui.v1';
export const DEFAULT_MODE: UsageMode = 'programming';
export const MODE_ORDER: readonly UsageMode[] = ['programming', 'pipeline'];

const TABS: readonly Tab[] = ['editor', 'code', 'machine', 'events', 'terminal'];
const LEFT_VIEWS: readonly LeftView[] = ['editor', 'code'];
const SIDE_VIEWS: readonly SideView[] = ['terminal', 'events'];
const MACHINE_VIEWS: readonly MachineView[] = [
  'cycles',
  'regs',
  'memory',
  'data',
  'pipeline',
  'stats',
];
const EVENT_FILTERS: readonly EventFilter[] = ['all', 'stalls', 'errors'];
const REGISTER_TABS: readonly RegisterTab[] = ['int', 'fp'];

export const MODE_PRESETS: Record<UsageMode, ModeUiState> = {
  programming: {
    tab: 'editor',
    leftView: 'editor',
    sideView: 'terminal',
    machineView: 'data',
    eventFilter: 'all',
  },
  pipeline: {
    tab: 'machine',
    leftView: 'code',
    sideView: 'events',
    machineView: 'cycles',
    eventFilter: 'all',
  },
};

export const MODE_TAB_ORDER: Record<UsageMode, readonly Tab[]> = {
  programming: ['editor', 'terminal', 'machine', 'code', 'events'],
  pipeline: ['machine', 'events', 'code', 'editor', 'terminal'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUsageMode(value: unknown): value is UsageMode {
  return value === 'programming' || value === 'pipeline';
}

function oneOf<T extends string>(value: unknown, values: readonly T[], fallback: T): T {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function defaultWrapLines(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches;
}

function defaultModeState(mode: UsageMode): ModeUiState {
  return { ...MODE_PRESETS[mode] };
}

export function defaultUiState(): UiStateV2 {
  return {
    version: 2,
    mode: DEFAULT_MODE,
    modes: {
      programming: defaultModeState('programming'),
      pipeline: defaultModeState('pipeline'),
    },
    registerTab: 'int',
    onlyUsedRegisters: true,
    wrapLines: defaultWrapLines(),
  };
}

function normalizeModeState(value: unknown, fallback: ModeUiState): ModeUiState {
  const record = isRecord(value) ? value : {};
  return {
    tab: oneOf(record.tab, TABS, fallback.tab),
    leftView: oneOf(record.leftView, LEFT_VIEWS, fallback.leftView),
    sideView: oneOf(record.sideView, SIDE_VIEWS, fallback.sideView),
    machineView: oneOf(record.machineView, MACHINE_VIEWS, fallback.machineView),
    eventFilter: oneOf(record.eventFilter, EVENT_FILTERS, fallback.eventFilter),
  };
}

function normalizeUiState(value: unknown, defaults: UiStateV2): UiStateV2 {
  const record = isRecord(value) ? value : {};
  const modes = isRecord(record.modes) ? record.modes : {};
  return {
    version: 2,
    mode: isUsageMode(record.mode) ? record.mode : defaults.mode,
    modes: {
      programming: normalizeModeState(modes.programming, defaults.modes.programming),
      pipeline: normalizeModeState(modes.pipeline, defaults.modes.pipeline),
    },
    registerTab: oneOf(record.registerTab, REGISTER_TABS, defaults.registerTab),
    onlyUsedRegisters:
      typeof record.onlyUsedRegisters === 'boolean'
        ? record.onlyUsedRegisters
        : defaults.onlyUsedRegisters,
    wrapLines: typeof record.wrapLines === 'boolean' ? record.wrapLines : defaults.wrapLines,
  };
}

function migrateLegacyUiState(value: unknown, defaults: UiStateV2): UiStateV2 {
  const record = isRecord(value) ? value : {};
  return {
    ...defaults,
    mode: 'pipeline',
    modes: {
      programming: defaults.modes.programming,
      pipeline: normalizeModeState(record, defaults.modes.pipeline),
    },
    registerTab: oneOf(record.registerTab, REGISTER_TABS, defaults.registerTab),
    onlyUsedRegisters:
      typeof record.onlyUsedRegisters === 'boolean'
        ? record.onlyUsedRegisters
        : defaults.onlyUsedRegisters,
    wrapLines: typeof record.wrapLines === 'boolean' ? record.wrapLines : defaults.wrapLines,
  };
}

function defaultStorage(): Pick<Storage, 'getItem'> | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readUiState(
  storage: Pick<Storage, 'getItem'> | null = defaultStorage(),
): UiStateV2 {
  const defaults = defaultUiState();
  if (!storage) return defaults;

  try {
    const raw = storage.getItem(UI_STORAGE_KEY);
    if (raw) {
      return normalizeUiState(JSON.parse(raw), defaults);
    }
  } catch {
    // Si el estado nuevo está corrupto, se intenta migrar el formato viejo.
  }

  try {
    const legacy = storage.getItem(LEGACY_UI_STORAGE_KEY);
    if (legacy) {
      return migrateLegacyUiState(JSON.parse(legacy), defaults);
    }
  } catch {
    // localStorage puede no estar disponible o tener datos corruptos.
  }

  return defaults;
}
