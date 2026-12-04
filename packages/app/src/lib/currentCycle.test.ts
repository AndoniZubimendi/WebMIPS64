import type { HistEntryView, SnapshotView } from '@webmips64/core/view';
import { describe, expect, it } from 'vitest';
import { currentCycleEntries, currentIfAddress, currentPipeline } from './currentCycle';

function makeSnapshot(history: HistEntryView[], cycles = 2): SnapshotView {
  return {
    loaded: true,
    cycles,
    config: { addLatency: 4, mulLatency: 7 },
    history,
  } as SnapshotView;
}

describe('currentCycleEntries', () => {
  it('devuelve el estado de cada instrucción en la columna del ciclo actual', () => {
    const snapshot = makeSnapshot([
      { addr: 0, mnemonic: 'daddi r1', startCycle: 0, cells: [{ stage: 'IF' }, { stage: 'ID' }] },
      { addr: 4, mnemonic: 'daddi r2', startCycle: 1, cells: [{ stage: 'IF' }] },
      { addr: 8, mnemonic: 'halt', startCycle: 2, cells: [] },
    ]);

    expect(currentCycleEntries(snapshot)).toEqual([
      { addr: 0, mnemonic: 'daddi r1', stage: 'ID' },
      { addr: 4, mnemonic: 'daddi r2', stage: 'IF' },
    ]);
    expect(currentIfAddress(snapshot)).toBe(4);
  });

  it('no devuelve instrucciones antes del primer ciclo', () => {
    const snapshot = makeSnapshot([{ addr: 0, mnemonic: 'daddi r1', startCycle: 0, cells: [] }], 0);
    expect(currentCycleEntries(snapshot)).toEqual([]);
    expect(currentIfAddress(snapshot)).toBeNull();
  });
});

describe('currentPipeline', () => {
  it('arma el pipeline con las etapas del ciclo actual', () => {
    const snapshot = makeSnapshot(
      [
        {
          addr: 0,
          mnemonic: 'add.d',
          startCycle: 0,
          cells: [{ stage: 'IF' }, { stage: 'ID' }, { stage: 'A0' }],
        },
        {
          addr: 4,
          mnemonic: 'mul.d',
          startCycle: 0,
          cells: [{ stage: 'IF' }, { stage: 'ID' }, { stage: 'M0' }],
        },
      ],
      3,
    );

    const pipe = currentPipeline(snapshot);
    expect(pipe?.add[0]).toEqual({ active: true, addr: 0, mnemonic: 'add.d' });
    expect(pipe?.mul[0]).toEqual({ active: true, addr: 4, mnemonic: 'mul.d' });
    expect(pipe?.ex.active).toBe(false);
  });
});
