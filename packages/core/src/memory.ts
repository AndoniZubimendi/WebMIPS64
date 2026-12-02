// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Memory and register buffers and endian conversion helpers.

import {
  cpuRUNNING,
  fROM_REGISTER,
  type Pipeline,
  type Processor,
} from './types';
import { f64, u64 } from './int64';

export function pack32(b: Uint8Array, offset = 0): number {
  return (
    (b[offset] |
      (b[offset + 1] << 8) |
      (b[offset + 2] << 16) |
      (b[offset + 3] << 24)) >>>
    0
  );
}

export function pack(b: Uint8Array, offset = 0): bigint {
  const lo = BigInt(pack32(b, offset));
  const hi = BigInt(pack32(b, offset + 4));
  return (hi << 32n) | lo;
}

export function unpack32(a: number, b: Uint8Array, offset = 0): void {
  b[offset] = a & 0xff;
  b[offset + 1] = (a >>> 8) & 0xff;
  b[offset + 2] = (a >>> 16) & 0xff;
  b[offset + 3] = (a >>> 24) & 0xff;
}

export function unpack(a: bigint, b: Uint8Array, offset = 0): void {
  const u = BigInt.asUintN(64, a);
  const lo = Number(u & 0xffffffffn);
  const hi = Number((u >> 32n) & 0xffffffffn);
  unpack32(lo, b, offset);
  unpack32(hi, b, offset + 4);
}

export function unpack16(a: number, b: Uint8Array, offset = 0): void {
  b[offset] = a & 0xff;
  b[offset + 1] = (a >> 8) & 0xff;
}

export function initProcessor(cpu: Processor, codesize: number, datasize: number): void {
  for (let i = 0; i < 64; i++) {
    cpu.rreg[i].val = 0n;
    cpu.wreg[i].val = 0n;
    cpu.rreg[i].source = fROM_REGISTER;
    cpu.wreg[i].source = fROM_REGISTER;
  }
  cpu.PC = 0;
  cpu.codesize = codesize >>> 0;
  cpu.datasize = datasize >>> 0;
  cpu.code = new Uint8Array(codesize);
  cpu.cstat = new Uint8Array(codesize);
  cpu.data = new Uint8Array(datasize);
  cpu.dstat = new Uint8Array(datasize);
  cpu.mm.fill(0);
  cpu.screen.fill(0);
  cpu.Terminal = new Uint8Array(0);
  cpu.nlines = 0;
  cpu.ncols = 0;
  cpu.drawit = false;
  cpu.keyboard = 0;
  cpu.fp_cc = false;
  cpu.status = cpuRUNNING;
}

export function initPipeline(pipe: Pipeline, adds: number, muls: number, divs: number): void {
  pipe.branch = false;
  pipe.next_is_delay_slot = false;
  pipe.destination = 0;
  pipe.ADD_LATENCY = adds;
  pipe.MUL_LATENCY = muls;
  pipe.DIV_LATENCY = divs;
  pipe.if_id.active = false;
  pipe.if_id.in_delay_slot = false;
  pipe.integer.active = false;
  pipe.ex_mem.active = false;
  pipe.mem_wb.active = false;
  for (let i = 0; i < adds; i++) {
    pipe.a[i].active = false;
  }
  for (let i = 0; i < muls; i++) {
    pipe.m[i].active = false;
  }
  pipe.div.active = false;
  pipe.div.cycles = 0;
  pipe.active = true;
  pipe.halting = false;
  pipe.mem_wb.condition = true;
  pipe.ex_mem.condition = true;
}

export function getRegVal(cpu: Processor, regnum: number): bigint {
  return cpu.rreg[regnum].val;
}

export function setRegVal(cpu: Processor, regnum: number, val: bigint): void {
  if (regnum === 0) {
    cpu.rreg[0].val = 0n;
    cpu.wreg[0].val = 0n;
    return;
  }
  cpu.rreg[regnum].val = BigInt.asUintN(64, val);
  cpu.wreg[regnum].val = BigInt.asUintN(64, val);
}

export function getFRegVal(cpu: Processor, regnum: number): number {
  return f64(cpu.rreg[regnum + 32].val);
}

export function setFRegVal(cpu: Processor, regnum: number, val: number): void {
  const u = u64(val);
  cpu.rreg[regnum + 32].val = u;
  cpu.wreg[regnum + 32].val = u;
}
