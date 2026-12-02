// WebMIPS64 — tests de la fachada del motor.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './api-types';
import { Engine } from './engine';

const program = `.text
    daddi r1, r0, 5
    daddi r2, r1, 7
    halt
`;

const inputProgram = `.text
    lui r3, 1
    daddi r2, r0, 8
    sw r2, 0(r3)
    ld r5, 8(r3)
    halt
`;

describe('Engine', () => {
  it('carga, ejecuta y devuelve un snapshot liviano', () => {
    const engine = new Engine(DEFAULT_CONFIG);
    expect(engine.load(program).ok).toBe(true);

    const run = engine.runBatch(1_000);
    expect(run.stoppedBy).toBe('halted');

    const snapshot = engine.snapshot({ includeData: false, includeHistory: false });
    expect(snapshot.status).toBe('halted');
    expect(snapshot.regs[1].value).toBe('0000000000000005');
    expect(snapshot.regs[2].value).toBe('000000000000000c');
    expect(snapshot.data).toEqual([]);
    expect(snapshot.history).toEqual([]);
  });

  it('se detiene al esperar entrada y continúa después de enviarla', () => {
    const engine = new Engine(DEFAULT_CONFIG);
    expect(engine.load(inputProgram).ok).toBe(true);

    expect(engine.runBatch(1_000).stoppedBy).toBe('input');
    expect(engine.sendInput('42').ok).toBe(true);
    expect(engine.runBatch(1_000).stoppedBy).toBe('halted');

    const snapshot = engine.snapshot({ includeData: false, includeHistory: false });
    expect(snapshot.regs[5].value).toBe('000000000000002a');
  });

  it('rechaza un programa inválido sin romper el motor', () => {
    const engine = new Engine(DEFAULT_CONFIG);
    const result = engine.load('.text\ninstruccion_inexistente r1, r2, r3\n');
    expect(result.ok).toBe(false);
    expect(result.errors?.length).toBeGreaterThan(0);
  });

  it('permite cambiar configuración y resetear', () => {
    const engine = new Engine(DEFAULT_CONFIG);
    expect(engine.setConfig({ ...DEFAULT_CONFIG, forwarding: false }).ok).toBe(true);
    expect(engine.config.forwarding).toBe(false);
    expect(engine.reset(true).ok).toBe(true);
  });
});
