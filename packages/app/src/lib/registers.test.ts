import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { describe, expect, it } from 'vitest';
import { collectUsedRegisters } from './registers';

function program(lines: string[]): ProgramView {
  return {
    codeSize: lines.length * 4,
    dataSize: 0,
    code: lines.map((text, index) => ({
      addr: index * 4,
      word: '00000000',
      text,
      used: true,
    })),
    data: [],
    symbols: [],
  };
}

function snapshot(regs: string[], fregs: string[]): SnapshotView {
  return {
    regs: regs.map((value) => ({ name: '', value, source: 'register' })),
    fregs: fregs.map((bits) => ({ name: '', bits, value: 0, source: 'register' })),
  } as SnapshotView;
}

describe('collectUsedRegisters', () => {
  it('detecta registros explícitos, alias, comentarios y valores no cero', () => {
    const used = collectUsedRegisters(
      program(['daddi $t0, $0, 1 ; r9 no cuenta', 'add.d f4, f5, f6', '; dadd r10, r11, r12']),
      snapshot(
        ['0000000000000000', '0000000000000000', '0000000000000000', '0000000000000000'],
        [],
      ),
    );

    expect([...used.int].sort((a, b) => a - b)).toEqual([0, 8]);
    expect([...used.fp].sort((a, b) => a - b)).toEqual([4, 5, 6]);
  });

  it('incluye r0 y los registros con valor distinto de cero', () => {
    const used = collectUsedRegisters(program([]), {
      ...snapshot(
        ['0000000000000001', '0000000000000000', '0000000000000002'],
        ['0000000000000003'],
      ),
    });
    expect(used.int.has(0)).toBe(true);
    expect(used.int.has(1)).toBe(false);
    expect(used.int.has(2)).toBe(true);
    expect(used.fp.has(0)).toBe(true);
  });
});
