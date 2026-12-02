import { useEffect, useState } from 'react';
import {
  type EventFilter,
  type LeftView,
  type MachineView,
  readUiState,
  type SideView,
  type Tab,
  UI_STORAGE_KEY,
} from '../lib/ui';

export function useUiPreferences() {
  const [initialUi] = useState(readUiState);
  const [tab, setTab] = useState<Tab>(initialUi.tab ?? 'editor');
  const [leftView, setLeftView] = useState<LeftView>(initialUi.leftView ?? 'editor');
  const [sideView, setSideView] = useState<SideView>(initialUi.sideView ?? 'terminal');
  const [machineView, setMachineView] = useState<MachineView>(initialUi.machineView ?? 'cycles');
  const [onlyWritten, setOnlyWritten] = useState(true);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');
  const [wrapLines, setWrapLines] = useState(
    () =>
      initialUi.wrapLines ??
      (typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches),
  );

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

  return {
    tab,
    setTab,
    leftView,
    setLeftView,
    sideView,
    setSideView,
    machineView,
    setMachineView,
    onlyWritten,
    setOnlyWritten,
    eventFilter,
    setEventFilter,
    wrapLines,
    setWrapLines,
  };
}
