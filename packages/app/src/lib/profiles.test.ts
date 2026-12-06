import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODE,
  LEGACY_UI_STORAGE_KEY,
  MODE_PRESETS,
  MODE_TAB_ORDER,
  readUiState,
  UI_STORAGE_KEY,
} from './profiles';

function storageWith(values: Record<string, string>): Pick<Storage, 'getItem'> {
  return {
    getItem: (key: string) => values[key] ?? null,
  };
}

describe('modos de uso', () => {
  it('arranca en Programación con los presets de cada modo', () => {
    const state = readUiState(storageWith({}));

    expect(state.mode).toBe(DEFAULT_MODE);
    expect(state.mode).toBe('programming');
    expect(state.modes.programming).toEqual(MODE_PRESETS.programming);
    expect(state.modes.pipeline).toEqual(MODE_PRESETS.pipeline);
    expect(state.modes.programming.machineView).toBe('data');
    expect(state.modes.programming.sideView).toBe('terminal');
    expect(state.modes.programming.eventFilter).toBe('all');
    expect(state.modes.pipeline.machineView).toBe('cycles');
    expect(state.modes.pipeline.sideView).toBe('events');
    expect(state.modes.pipeline.eventFilter).toBe('all');
  });

  it('migra el estado v1 conservando la disposición actual como Pipeline', () => {
    const state = readUiState(
      storageWith({
        [LEGACY_UI_STORAGE_KEY]: JSON.stringify({
          tab: 'machine',
          leftView: 'editor',
          sideView: 'events',
          machineView: 'cycles',
          registerTab: 'fp',
          onlyUsedRegisters: false,
          wrapLines: true,
        }),
      }),
    );

    expect(state.version).toBe(2);
    expect(state.mode).toBe('pipeline');
    expect(state.modes.pipeline).toMatchObject({
      tab: 'machine',
      leftView: 'editor',
      sideView: 'events',
      machineView: 'cycles',
    });
    expect(state.modes.programming).toEqual(MODE_PRESETS.programming);
    expect(state.registerTab).toBe('fp');
    expect(state.onlyUsedRegisters).toBe(false);
    expect(state.wrapLines).toBe(true);
  });

  it('prefiere v2 y descarta valores inválidos sin romper la UI', () => {
    const state = readUiState(
      storageWith({
        [UI_STORAGE_KEY]: JSON.stringify({
          mode: 'otro',
          modes: {
            programming: { tab: 'events', leftView: 'code', machineView: 'stats' },
            pipeline: { sideView: 'terminal' },
          },
          registerTab: 'otro',
          wrapLines: 'sí',
        }),
      }),
    );

    expect(state.mode).toBe('programming');
    expect(state.modes.programming).toEqual({
      tab: 'events',
      leftView: 'code',
      sideView: MODE_PRESETS.programming.sideView,
      machineView: 'stats',
      eventFilter: MODE_PRESETS.programming.eventFilter,
    });
    expect(state.modes.pipeline).toMatchObject({
      tab: MODE_PRESETS.pipeline.tab,
      sideView: 'terminal',
      machineView: MODE_PRESETS.pipeline.machineView,
    });
    expect(state.registerTab).toBe('int');
    expect(state.wrapLines).toBe(false);
  });

  it('ordena la bottom nav según el modo', () => {
    expect(MODE_TAB_ORDER.programming[0]).toBe('editor');
    expect(MODE_TAB_ORDER.pipeline[0]).toBe('machine');
    expect(MODE_TAB_ORDER.pipeline[1]).toBe('events');
    expect(MODE_TAB_ORDER.programming).toHaveLength(5);
    expect(MODE_TAB_ORDER.pipeline).toHaveLength(5);
  });
});
