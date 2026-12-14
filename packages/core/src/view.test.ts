import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './api-types';
import { Engine } from './engine';

describe('historial de ciclos', () => {
  it('muestra nop para un fetch fuera del código ensamblado', () => {
    const program = `.text
    daddi r1, r0, 1
    jal f
    halt
f:  jr r31
`;
    const engine = new Engine(DEFAULT_CONFIG);
    expect(engine.load(program).ok).toBe(true);
    expect(engine.runBatch(100).stoppedBy).toBe('halted');

    const snapshot = engine.snapshot({ includeData: false, includeHistory: true });
    const fetchedPastEnd = snapshot.history.find((entry) => entry.addr === 0x10);
    expect(fetchedPastEnd?.mnemonic).toBe('nop');
    expect(fetchedPastEnd?.cells).toEqual([{ stage: 'IF' }]);
  });
});
