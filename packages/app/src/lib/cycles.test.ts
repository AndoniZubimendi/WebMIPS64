import type { HistEntryView } from '@webmips64/core/view';
import { describe, expect, it } from 'vitest';
import { cycleCellCause, cycleCellLabel } from './cycles';

function labels(entry: HistEntryView): string[] {
  return entry.cells.map((_, index) => cycleCellLabel(entry, index));
}

describe('cycleCellLabel', () => {
  it('no repite la etiqueta de una etapa que espera', () => {
    const entry: HistEntryView = {
      addr: 0,
      mnemonic: 'halt',
      startCycle: 3,
      cells: [{ stage: 'IF' }, { stage: 'IF' }, { stage: 'IF' }, { stage: 'IF' }, { stage: 'ID' }],
    };
    expect(labels(entry)).toEqual(['IF', '', '', '', 'ID']);
  });

  it('muestra los stalls de ID y deja ID en el ciclo de avance', () => {
    const entry: HistEntryView = {
      addr: 8,
      mnemonic: 'mul.d',
      startCycle: 2,
      cells: [
        { stage: 'IF' },
        { stage: 'ID' },
        { stage: 'ID', cause: 'war' },
        { stage: 'ID', cause: 'war' },
        { stage: 'ID', cause: 'war' },
        { stage: 'M0' },
      ],
    };
    expect(labels(entry)).toEqual(['IF', 'WAR', 'WAR', 'WAR', 'ID', 'M0']);
    expect(entry.cells.map((_, index) => cycleCellCause(entry, index))).toEqual([
      undefined,
      'war',
      'war',
      'war',
      undefined,
      undefined,
    ]);
  });
});
