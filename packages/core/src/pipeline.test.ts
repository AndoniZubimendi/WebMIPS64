// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from 'vitest';
import { createAssemblerState, openit } from './asm';
import { initPipeline, initProcessor } from './memory';
import { clockTick } from './pipeline';
import { createPipeline, createProcessor, createResult, HALTED } from './types';

describe('pipeline state machine', () => {
  it('executes simple arithmetic instructions across the 5 pipeline stages', () => {
    const src = `
	.text
	daddi r1,r0,10
	daddi r2,r0,20
	dadd r3,r1,r2
	halt
`;
    const cpu = createProcessor();
    initProcessor(cpu, 1024, 1024);
    const pipe = createPipeline();
    initPipeline(pipe, 4, 7, 24);

    const asm = createAssemblerState(1024, 1024);
    asm.cpu = cpu;
    const [ret, errs] = openit(asm, src);
    expect(ret).toBe(0);
    expect(errs.length).toBe(0);

    let cycles = 0;
    const res = createResult();
    while (cycles < 100) {
      cycles++;
      const st = clockTick(pipe, cpu, true, false, false, res);
      if (st === HALTED) break;
    }

    expect(cpu.rreg[1].val).toBe(10n);
    expect(cpu.rreg[2].val).toBe(20n);
    expect(cpu.rreg[3].val).toBe(30n);
    expect(cycles).toBe(8); // 4 instructions + 4 latency to clear pipe
  });

  it('handles RAW hazards without forwarding by inserting stalls', () => {
    const src = `
	.text
	daddi r1,r0,5
	dadd r2,r1,r1
	halt
`;
    const runSimulation = (forwarding: boolean) => {
      const cpu = createProcessor();
      initProcessor(cpu, 1024, 1024);
      const pipe = createPipeline();
      initPipeline(pipe, 4, 7, 24);

      const asm = createAssemblerState(1024, 1024);
      asm.cpu = cpu;
      openit(asm, src);

      let cycles = 0;
      const res = createResult();
      while (cycles < 100) {
        cycles++;
        const st = clockTick(pipe, cpu, forwarding, false, false, res);
        if (st === HALTED) break;
      }
      return { cycles, r2: cpu.rreg[2].val };
    };

    const fw = runSimulation(true);
    const nf = runSimulation(false);

    expect(fw.r2).toBe(10n);
    expect(nf.r2).toBe(10n);
    // Non-forwarding has 2 RAW stalls
    expect(nf.cycles).toBe(fw.cycles + 2);
  });
});
