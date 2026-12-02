import type { Message } from '@webmips64/core';
import { messageText } from '@webmips64/core';
import type { SnapshotView } from '@webmips64/core/view';

export type Tab = 'editor' | 'code' | 'machine' | 'events' | 'terminal';
export type MachineView = 'cycles' | 'regs' | 'memory' | 'pipeline' | 'stats';
export type EventFilter = 'all' | 'stalls' | 'errors';
export type LeftView = 'editor' | 'code';
export type SideView = 'terminal' | 'events';
export type LayoutMode = 'mobile' | 'tablet' | 'wide';

export interface UiState {
  tab?: Tab;
  leftView?: LeftView;
  sideView?: SideView;
  machineView?: MachineView;
  wrapLines?: boolean;
}

export const UI_STORAGE_KEY = 'webmips.ui.v1';
export const CYCLE_CELL = 34;
export const BATCH = 5_000;

export const snapshotOptions = (withData: boolean, withHistory = false) => ({
  includeData: withData,
  includeHistory: withHistory,
});

export function readUiState(): UiState {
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

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function statusLabel(snapshot: SnapshotView | null, messages?: Message[] | null): string {
  if (snapshot?.status === 'waiting_input') return 'Esperando entrada';
  if (snapshot?.status === 'halted') return 'Finalizado';
  const message = messages?.find((item) => !item.code.endsWith('_stall')) ?? messages?.[0];
  if (message) return messageText(message);
  return 'Listo';
}

export function pcHex(pc: number | undefined): string {
  return `0x${(pc ?? 0).toString(16).padStart(8, '0')}`;
}
