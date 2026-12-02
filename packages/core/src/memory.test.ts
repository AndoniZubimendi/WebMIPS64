// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from 'vitest';
import {
  getFRegVal,
  getRegVal,
  initPipeline,
  initProcessor,
  pack,
  pack32,
  setFRegVal,
  setRegVal,
  unpack,
  unpack16,
  unpack32,
} from './memory';
import { createPipeline, createProcessor } from './types';

describe('memory and registers', () => {
  it('correctly packs and unpacks 16, 32, and 64-bit integers with little-endian ordering', () => {
    const buf = new Uint8Array(8);

    unpack32(0x12345678, buf, 0);
    expect(buf[0]).toBe(0x78);
    expect(buf[1]).toBe(0x56);
    expect(buf[2]).toBe(0x34);
    expect(buf[3]).toBe(0x12);
    expect(pack32(buf, 0)).toBe(0x12345678);

    unpack16(0x1234, buf, 4);
    expect(buf[4]).toBe(0x34);
    expect(buf[5]).toBe(0x12);

    unpack(0x0123456789ABCDEFn, buf, 0);
    expect(pack(buf, 0)).toBe(0x0123456789ABCDEFn);
  });

  it('initializes processor and respects R0 read-only invariant', () => {
    const cpu = createProcessor();
    initProcessor(cpu, 1024, 1024);

    expect(cpu.codesize).toBe(1024);
    expect(cpu.datasize).toBe(1024);
    expect(cpu.code.length).toBe(1024);
    expect(cpu.data.length).toBe(1024);

    setRegVal(cpu, 1, 0x123456789n);
    expect(getRegVal(cpu, 1)).toBe(0x123456789n);

    // R0 must stay 0
    setRegVal(cpu, 0, 0x9999n);
    expect(getRegVal(cpu, 0)).toBe(0n);
  });

  it('sets and gets floating point registers', () => {
    const cpu = createProcessor();
    initProcessor(cpu, 1024, 1024);

    setFRegVal(cpu, 2, 3.14159);
    expect(getFRegVal(cpu, 2)).toBeCloseTo(3.14159);
    // Corresponding register index is 32 + 2 = 34
    expect(getRegVal(cpu, 34)).not.toBe(0n);
  });

  it('initializes pipeline properly', () => {
    const pipe = createPipeline();
    initPipeline(pipe, 4, 7, 24);

    expect(pipe.active).toBe(true);
    expect(pipe.ADD_LATENCY).toBe(4);
    expect(pipe.MUL_LATENCY).toBe(7);
    expect(pipe.DIV_LATENCY).toBe(24);
    expect(pipe.if_id.active).toBe(false);
  });
});
