// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Pipeline history tracking ("Cycles" view and golden trace generator).
// Ported from the non-UI logic of the original WinMIPS64 C++ sources (WinMIPS64Doc.cpp).

import {
  type Pipeline,
  type Processor,
  type Result,
  STALLED,
  stADDEX,
  stDIVEX,
  stIDECODE,
  stIFETCH,
  stINTEX,
  stMEMORY,
  stMULEX,
  stWRITEB,
} from './types';

export interface HistStore {
  n(): number;
  setN(v: number): void;
  ir(i: number): number;
  setIR(i: number, v: number): void;
  start(i: number): number;
  setStart(i: number, v: number): void;
  get(i: number, cc: number): [number, number, number]; // [stage, sub, cause]
  setStage(i: number, cc: number, v: number): void;
  setSub(i: number, cc: number, v: number): void;
  setCause(i: number, cc: number, v: number): void;
  shift(): void;
  capacity(): number;
}

export const recStatus = 500;
export const recSize = 8 + 3 * recStatus; // 1508 bytes
export const flatRecs = 50;

export class FlatHist implements HistStore {
  private buf: Uint8Array;
  private entries: number;

  constructor() {
    this.buf = new Uint8Array(flatRecs * recSize);
    this.entries = 1;
  }

  private rd(off: number): number {
    if (off < 0 || off >= this.buf.length) return 0;
    return this.buf[off];
  }

  private wr(off: number, v: number): void {
    if (off < 0 || off >= this.buf.length) return;
    this.buf[off] = v & 0xff;
  }

  private rd32(off: number): number {
    return (
      (this.rd(off) |
        (this.rd(off + 1) << 8) |
        (this.rd(off + 2) << 16) |
        (this.rd(off + 3) << 24)) >>>
      0
    );
  }

  private wr32(off: number, v: number): void {
    this.wr(off, v & 0xff);
    this.wr(off + 1, (v >>> 8) & 0xff);
    this.wr(off + 2, (v >>> 16) & 0xff);
    this.wr(off + 3, (v >>> 24) & 0xff);
  }

  private sOff(i: number, cc: number): number {
    return i * recSize + 8 + 3 * cc;
  }

  n(): number {
    return this.entries;
  }
  setN(v: number): void {
    this.entries = v;
  }
  capacity(): number {
    return flatRecs;
  }
  ir(i: number): number {
    return this.rd32(i * recSize);
  }
  setIR(i: number, v: number): void {
    this.wr32(i * recSize, v);
  }
  start(i: number): number {
    return this.rd32(i * recSize + 4);
  }
  setStart(i: number, v: number): void {
    this.wr32(i * recSize + 4, v);
  }
  get(i: number, cc: number): [number, number, number] {
    const o = this.sOff(i, cc);
    return [this.rd(o), this.rd(o + 1), this.rd(o + 2)];
  }
  setStage(i: number, cc: number, v: number): void {
    this.wr(this.sOff(i, cc), v);
  }
  setSub(i: number, cc: number, v: number): void {
    this.wr(this.sOff(i, cc) + 1, v);
  }
  setCause(i: number, cc: number, v: number): void {
    this.wr(this.sOff(i, cc) + 2, v);
  }
  shift(): void {
    const src = this.buf.subarray(recSize, (this.entries + 1) * recSize);
    this.buf.set(src, 0);
  }
}

export interface HistCellStruct {
  stage: number;
  sub: number;
  cause: number;
}

export interface UIRec {
  ir: number;
  start: number;
  st: HistCellStruct[];
}

export class UIHist implements HistStore {
  recs: UIRec[];
  entries: number;
  cap: number;

  constructor(capacity: number) {
    if (capacity < 2) capacity = 2;
    this.cap = capacity;
    this.entries = 1;
    this.recs = Array.from({ length: capacity }, () => ({
      ir: 0,
      start: 0,
      st: [],
    }));
  }

  n(): number {
    return this.entries;
  }
  setN(v: number): void {
    this.entries = v;
  }
  capacity(): number {
    return this.cap;
  }
  ir(i: number): number {
    return this.recs[i].ir;
  }
  setIR(i: number, v: number): void {
    this.recs[i].ir = v >>> 0;
  }
  start(i: number): number {
    return this.recs[i].start;
  }
  setStart(i: number, v: number): void {
    this.recs[i].start = v >>> 0;
  }

  private cell(i: number, cc: number): HistCellStruct {
    const r = this.recs[i];
    if (cc < 0 || cc > 1 << 20) {
      return { stage: 0, sub: 0, cause: 0 };
    }
    while (r.st.length <= cc) {
      r.st.push({ stage: 0, sub: 0, cause: 0 });
    }
    return r.st[cc];
  }

  get(i: number, cc: number): [number, number, number] {
    const r = this.recs[i];
    if (cc < 0 || cc >= r.st.length) {
      return [0, 0, 0];
    }
    const c = r.st[cc];
    return [c.stage, c.sub, c.cause];
  }

  setStage(i: number, cc: number, v: number): void {
    this.cell(i, cc).stage = v & 0xff;
  }
  setSub(i: number, cc: number, v: number): void {
    this.cell(i, cc).sub = v & 0xff;
  }
  setCause(i: number, cc: number, v: number): void {
    this.cell(i, cc).cause = v & 0xff;
  }

  shift(): void {
    const r0 = this.recs[0];
    for (let i = 0; i < this.recs.length - 1; i++) {
      this.recs[i] = this.recs[i + 1];
    }
    r0.st = [];
    r0.ir = 0;
    r0.start = 0;
    this.recs[this.recs.length - 1] = r0;
  }
}

export function histClear(h: HistStore): void {
  h.setN(1);
  h.setIR(0, 0);
  h.setStart(0, 0);
  h.setStage(0, 0, stIFETCH);
}

export function updateHistory(
  h: HistStore,
  pipe: Pipeline,
  cpu: Processor,
  res: Result,
  cycles: number,
): void {
  for (let i = 0; i < h.n(); i++) {
    const previous = h.ir(i);
    const cc = (cycles - h.start(i)) | 0;
    const [stage, substage] = h.get(i, cc - 1);
    const sub = substage | 0;

    switch (stage) {
      case stIFETCH:
        if (pipe.if_id.active) {
          if (pipe.if_id.IR === previous) {
            h.setStage(i, cc, stIDECODE);
            h.setCause(i, cc, 0);
          } else {
            h.setStage(i, cc, stIFETCH);
            h.setCause(i, cc, res.IF);
          }
        } else {
          h.setStage(i, cc, 0);
          h.setCause(i, cc, 0);
        }
        break;

      case stIDECODE: {
        let passed = false;
        if (pipe.integer.active && pipe.integer.IR === previous && res.ID !== STALLED) {
          passed = true;
          h.setStage(i, cc, stINTEX);
          h.setCause(i, cc, 0);
        }
        if (pipe.m[0].active && pipe.m[0].IR === previous && res.ID !== STALLED) {
          passed = true;
          h.setStage(i, cc, stMULEX);
          h.setSub(i, cc, 0);
          h.setCause(i, cc, 0);
        }
        if (pipe.a[0].active && pipe.a[0].IR === previous && res.ID !== STALLED) {
          passed = true;
          h.setStage(i, cc, stADDEX);
          h.setSub(i, cc, 0);
          h.setCause(i, cc, 0);
        }
        if (pipe.div.active && pipe.div.IR === previous && res.ID !== STALLED) {
          passed = true;
          h.setStage(i, cc, stDIVEX);
          h.setCause(i, cc, 0);
        }
        if (!passed) {
          h.setStage(i, cc, stIDECODE);
          h.setCause(i, cc, res.ID);
        }
        break;
      }

      case stINTEX:
        if (pipe.ex_mem.active && pipe.ex_mem.IR === previous) {
          h.setStage(i, cc, stMEMORY);
          h.setCause(i, cc, 0);
        } else {
          h.setStage(i, cc, stINTEX);
          h.setCause(i, cc, res.EX);
        }
        break;

      case stMULEX:
      case stADDEX: {
        const lat = stage === stMULEX ? pipe.MUL_LATENCY : pipe.ADD_LATENCY;
        const units = stage === stMULEX ? pipe.m : pipe.a;
        const rs = stage === stMULEX ? res.MULTIPLIER : res.ADDER;
        if (sub === lat - 1) {
          if (pipe.ex_mem.active && pipe.ex_mem.IR === previous) {
            h.setStage(i, cc, stMEMORY);
            h.setCause(i, cc, 0);
          } else {
            h.setStage(i, cc, stage);
            h.setSub(i, cc, sub);
            h.setCause(i, cc, rs[lat - 1]);
          }
        } else {
          let nextActive = false;
          let nextIR = 0;
          if (sub + 1 < units.length) {
            nextActive = units[sub + 1].active;
            nextIR = units[sub + 1].IR;
          }
          if (nextActive && nextIR === previous) {
            h.setStage(i, cc, stage);
            h.setSub(i, cc, sub + 1);
            h.setCause(i, cc, 0);
          } else {
            h.setStage(i, cc, stage);
            h.setSub(i, cc, sub);
            const c = sub < rs.length ? rs[sub] : 0;
            h.setCause(i, cc, c);
          }
        }
        break;
      }

      case stDIVEX:
        if (pipe.ex_mem.active && pipe.ex_mem.IR === previous) {
          h.setStage(i, cc, stMEMORY);
          h.setCause(i, cc, 0);
        } else {
          h.setStage(i, cc, stDIVEX);
          h.setCause(i, cc, res.DIVIDER);
        }
        break;

      case stMEMORY:
        if (pipe.mem_wb.active && pipe.mem_wb.IR === previous) {
          h.setStage(i, cc, stWRITEB);
          h.setCause(i, cc, 0);
        } else {
          h.setStage(i, cc, stMEMORY);
          h.setCause(i, cc, res.MEM);
        }
        break;

      default: // WRITEB and anything else
        h.setStage(i, cc, 0);
        h.setCause(i, cc, 0);
        break;
    }
  }

  // make a new entry
  const n = h.n();
  if ((res.ID === 0 || res.ID === 10 || cpu.PC !== h.ir(n - 1)) && pipe.active) {
    h.setIR(n, cpu.PC);
    h.setStage(n, 0, stIFETCH);
    h.setCause(n, 0, 0);
    h.setStart(n, cycles);
    h.setN(n + 1);
  }
  if (h.n() === h.capacity()) {
    h.setN(h.n() - 1);
    h.shift();
  }
}
