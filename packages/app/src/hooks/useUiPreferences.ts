import { useCallback, useEffect, useState } from 'react';
import { MODE_PRESETS, type ModeUiState, readUiState, UI_STORAGE_KEY } from '../lib/profiles';
import type {
  EventFilter,
  LeftView,
  MachineView,
  RegisterTab,
  SideView,
  Tab,
  UsageMode,
} from '../lib/ui';

export function useUiPreferences() {
  const [ui, setUi] = useState(readUiState);
  const [layoutRevision, setLayoutRevision] = useState(0);
  const current = ui.modes[ui.mode];
  const [onlyWritten, setOnlyWritten] = useState(true);

  const updateModeState = useCallback((patch: Partial<ModeUiState>) => {
    setUi((previous) => ({
      ...previous,
      modes: {
        ...previous.modes,
        [previous.mode]: { ...previous.modes[previous.mode], ...patch },
      },
    }));
  }, []);

  const setTab = useCallback((tab: Tab) => updateModeState({ tab }), [updateModeState]);
  const setLeftView = useCallback(
    (leftView: LeftView) => updateModeState({ leftView }),
    [updateModeState],
  );
  const setSideView = useCallback(
    (sideView: SideView) => updateModeState({ sideView }),
    [updateModeState],
  );
  const setMachineView = useCallback(
    (machineView: MachineView) => updateModeState({ machineView }),
    [updateModeState],
  );
  const setEventFilter = useCallback(
    (eventFilter: EventFilter) => updateModeState({ eventFilter }),
    [updateModeState],
  );

  const setMode = useCallback((mode: UsageMode) => {
    setUi((previous) => (previous.mode === mode ? previous : { ...previous, mode }));
  }, []);

  const resetModeLayout = useCallback(() => {
    try {
      for (const group of ['wide', 'wide-side', 'tablet', 'tablet-side', 'tablet-side-stats']) {
        window.localStorage.removeItem(`react-resizable-panels:webmips.panels.${group}.${ui.mode}`);
      }
      window.localStorage.removeItem('react-resizable-panels:webmips.panels.machine-data');
    } catch {
      // localStorage puede no estar disponible.
    }
    setUi((previous) => ({
      ...previous,
      modes: {
        ...previous.modes,
        [previous.mode]: { ...MODE_PRESETS[previous.mode] },
      },
    }));
    setLayoutRevision((revision) => revision + 1);
  }, [ui.mode]);

  const setRegisterTab = useCallback((registerTab: RegisterTab) => {
    setUi((previous) => ({ ...previous, registerTab }));
  }, []);

  const setOnlyUsedRegisters = useCallback((onlyUsedRegisters: boolean) => {
    setUi((previous) => ({ ...previous, onlyUsedRegisters }));
  }, []);

  const setWrapLines = useCallback((value: boolean | ((previous: boolean) => boolean)) => {
    setUi((previous) => ({
      ...previous,
      wrapLines: typeof value === 'function' ? value(previous.wrapLines) : value,
    }));
  }, []);

  // Recordar el modo, las vistas de cada modo y las preferencias globales.
  useEffect(() => {
    try {
      window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(ui));
    } catch {
      // localStorage puede no estar disponible (modo privado, cuota, etc.).
    }
  }, [ui]);

  return {
    mode: ui.mode,
    setMode,
    resetModeLayout,
    layoutRevision,
    tab: current.tab,
    setTab,
    leftView: current.leftView,
    setLeftView,
    sideView: current.sideView,
    setSideView,
    machineView: current.machineView,
    setMachineView,
    registerTab: ui.registerTab,
    setRegisterTab,
    onlyUsedRegisters: ui.onlyUsedRegisters,
    setOnlyUsedRegisters,
    onlyWritten,
    setOnlyWritten,
    eventFilter: current.eventFilter,
    setEventFilter,
    wrapLines: ui.wrapLines,
    setWrapLines,
  };
}
