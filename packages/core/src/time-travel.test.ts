// WebMIPS64 — tests de máquina del tiempo y bitácora de eventos.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './api-types';
import { Sim } from './sim';

const program = `.data
val: .word 7
.text
    daddi r1, r0, 1
    daddi r2, r0, 2
    dadd r3, r1, r2
    ld r4, val(r0)
    dadd r5, r4, r1
    halt
`;

describe('máquina del tiempo y eventos', () => {
  it('retrocede y avanza restaurando el estado', () => {
    const sim = new Sim(DEFAULT_CONFIG);
    expect(sim.load(program)).toEqual([]);
    sim.runTo(1_000);

    const finalCycle = sim.cycles;
    const finalR3 = sim.cpu.rreg[3].val;
    expect(sim.timeTravelInfo().length).toBeGreaterThan(1);

    expect(sim.stepBack()).toBe(true);
    expect(sim.cycles).toBe(finalCycle - 1);
    expect(sim.timeTravelInfo().cycle).toBe(finalCycle - 1);

    expect(sim.stepForward()).toBe(true);
    expect(sim.cycles).toBe(finalCycle);
    expect(sim.cpu.rreg[3].val).toBe(finalR3);
  });

  it('puede volver a un ciclo concreto', () => {
    const sim = new Sim(DEFAULT_CONFIG);
    sim.load(program);
    sim.runTo(1_000);

    expect(sim.goToCycle(2)).toBe(true);
    expect(sim.cycles).toBe(2);

    expect(sim.goToCycle(999_999)).toBe(false);
    expect(sim.cycles).toBe(2);
  });

  it('respeta el límite configurable de snapshots', () => {
    const sim = new Sim(DEFAULT_CONFIG);
    sim.setSnapshotCap(10);
    sim.load(program);
    sim.runTo(1_000);

    expect(sim.timeTravelInfo().length).toBeLessThanOrEqual(10);
    expect(sim.timeTravelInfo().lastCycle).toBe(sim.cycles);
  });

  it('registra eventos con ciclo y unidad', () => {
    const sim = new Sim(DEFAULT_CONFIG);
    sim.load(program);
    sim.runTo(1_000);

    expect(sim.eventLog.length).toBeGreaterThan(0);
    expect(sim.eventLog.some((event) => event.code === 'raw_stall')).toBe(true);
    const snapshot = sim.snapshot();
    expect(snapshot.eventLog.length).toBeGreaterThan(0);
    expect(snapshot.eventLog.every((event) => event.cycle <= sim.cycles)).toBe(true);
  });
});
