import type { PipeView, SnapshotView, StageSlot } from '@webmips64/core/view';

export interface CurrentCycleEntry {
  addr: number;
  mnemonic: string;
  stage: string;
  cause?: string;
}

// Estado de cada instrucción durante el ciclo actual. Es la misma columna que
// muestra la vista de ciclos: `cycles` es 1-based y `startCycle` 0-based.
export function currentCycleEntries(snapshot: SnapshotView | null): CurrentCycleEntry[] {
  if (!snapshot?.loaded || snapshot.cycles < 1) return [];

  const entries: CurrentCycleEntry[] = [];
  for (const entry of snapshot.history) {
    const index = snapshot.cycles - entry.startCycle - 1;
    const cell = entry.cells[index];
    if (!cell?.stage) continue;
    entries.push({
      addr: entry.addr,
      mnemonic: entry.mnemonic,
      stage: cell.stage,
      ...(cell.cause ? { cause: cell.cause } : {}),
    });
  }
  return entries;
}

export function currentIfAddress(snapshot: SnapshotView | null): number | null {
  return currentCycleEntries(snapshot).find((entry) => entry.stage === 'IF')?.addr ?? null;
}

// PC visible para el ciclo actual: el de la instrucción que está en IF. Si el
// ciclo no tiene fetch, se conserva el PC arquitectónico del snapshot.
export function currentPc(snapshot: SnapshotView | null): number | undefined {
  return currentIfAddress(snapshot) ?? snapshot?.pc;
}

function emptySlot(): StageSlot {
  return { active: false, addr: 0, mnemonic: '' };
}

// Arma el diagrama de pipeline con las etapas del ciclo actual, en lugar de
// usar el estado posterior al ciclo (que ya corresponde al ciclo siguiente).
export function currentPipeline(snapshot: SnapshotView | null): PipeView | null {
  if (!snapshot) return null;

  const addLatency = Math.max(1, snapshot.config.addLatency ?? 4);
  const mulLatency = Math.max(1, snapshot.config.mulLatency ?? 7);
  const pipe: PipeView = {
    if: emptySlot(),
    id: emptySlot(),
    ex: emptySlot(),
    add: Array.from({ length: addLatency }, emptySlot),
    mul: Array.from({ length: mulLatency }, emptySlot),
    div: emptySlot(),
    mem: emptySlot(),
    wb: emptySlot(),
  };

  for (const entry of currentCycleEntries(snapshot)) {
    const slot: StageSlot = {
      active: true,
      addr: entry.addr,
      mnemonic: entry.mnemonic.trim().split(/\s+/)[0] ?? entry.mnemonic,
    };

    switch (entry.stage) {
      case 'IF':
        pipe.if = slot;
        break;
      case 'ID':
        pipe.id = slot;
        break;
      case 'EX':
        pipe.ex = slot;
        break;
      case 'DIV':
        pipe.div = slot;
        break;
      case 'MEM':
        pipe.mem = slot;
        break;
      case 'WB':
        pipe.wb = slot;
        break;
      default: {
        const add = /^A(\d+)$/.exec(entry.stage);
        if (add) {
          pipe.add[Number(add[1])] = slot;
          break;
        }
        const mul = /^M(\d+)$/.exec(entry.stage);
        if (mul) {
          pipe.mul[Number(mul[1])] = slot;
        }
      }
    }
  }

  return pipe;
}
