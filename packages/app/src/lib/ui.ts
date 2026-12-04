import type { Message } from '@webmips64/core';
import { messageText } from '@webmips64/core';
import type { SnapshotView } from '@webmips64/core/view';
import type { TFunction } from './i18n';

export type Tab = 'editor' | 'code' | 'machine' | 'events' | 'terminal';
export type MachineView = 'cycles' | 'regs' | 'memory' | 'pipeline' | 'stats';
export type RegisterTab = 'int' | 'fp';
export type EventFilter = 'all' | 'stalls' | 'errors';
export type LeftView = 'editor' | 'code';
export type SideView = 'terminal' | 'events';
export type LayoutMode = 'mobile' | 'tablet' | 'wide';

export interface UiState {
  tab?: Tab;
  leftView?: LeftView;
  sideView?: SideView;
  machineView?: MachineView;
  registerTab?: RegisterTab;
  onlyUsedRegisters?: boolean;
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

export function statusLabel(
  snapshot: SnapshotView | null,
  messages: Message[] | null | undefined,
  t: TFunction,
): string {
  if (snapshot?.status === 'waiting_input') return t('app.waitingInput');
  if (snapshot?.status === 'halted') return t('app.halted');
  const message = messages?.find((item) => !item.code.endsWith('_stall')) ?? messages?.[0];
  if (!message) return t('app.ready');

  switch (message.code) {
    case 'raw_stall':
      return t('message.rawStall', { stage: message.stage ?? '', reg: message.reg ?? '' });
    case 'waw_stall':
      return t('message.wawStall', { stage: message.stage ?? '', reg: message.reg ?? '' });
    case 'war_stall':
      return t('message.warStall', { stage: message.stage ?? '', reg: message.reg ?? '' });
    case 'branch_taken_stall':
      return t('message.branchTakenStall');
    case 'branch_mispredicted_stall':
      return t('message.branchMispredictedStall');
    case 'structural_stall':
      return t('message.structuralStall', { stage: message.stage ?? '' });
    case 'no_such_code_memory':
      return t('message.noSuchCodeMemory');
    case 'integer_overflow':
      return t('message.integerOverflow');
    case 'divide_by_zero':
      return t('message.divideByZero');
    case 'uninitialized_memory':
      return t('message.uninitializedMemory');
    case 'no_such_data_memory':
      return t('message.noSuchDataMemory');
    case 'data_misaligned':
      return t('message.dataMisaligned');
    case 'unpredictable_delay_slot':
      return t('message.unpredictableDelaySlot');
    case 'unpredictable_division':
      return t('message.unpredictableDivision');
    case 'waiting_input':
      return t('message.waitingInput');
    default:
      return messageText(message);
  }
}

export function pcHex(pc: number | undefined): string {
  return `0x${(pc ?? 0).toString(16).padStart(8, '0')}`;
}
