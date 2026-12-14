// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Types and serializers for UI Snapshots and static program views.
// Ported from the non-UI logic of the original WinMIPS64 C++ sources (IOView.cpp).

import type { Config, Message } from './api-types';
import { recStatus } from './history';
import { f64, toHex64 } from './int64';
import { pack, pack32 } from './memory';
import type { Sim, SimEventLogEntry } from './sim';
import {
  BRANCH_MISPREDICTED_STALL,
  BRANCH_TAKEN_STALL,
  fROM_ADD,
  fROM_DIV,
  fROM_EX,
  fROM_ID,
  fROM_MEM,
  fROM_MUL,
  fROM_REGISTER,
  gSXY,
  nOT_AVAILABLE,
  RAW,
  STRUCTURAL,
  type SymbolEntry,
  stADDEX,
  stDIVEX,
  stIDECODE,
  stIFETCH,
  stINTEX,
  stMEMORY,
  stMULEX,
  stWRITEB,
  WAR,
  WAW,
} from './types';
import { registerName } from './utils';

export interface CodeLineView {
  addr: number;
  word: string;
  text: string;
  label?: string;
  /** Línea 1-based del fuente original, para resaltarla en el editor. */
  line?: number;
  used: boolean;
}

export interface DataLineView {
  addr: number;
  text: string;
  label?: string;
}

export interface SymbolView {
  name: string;
  addr: number;
  kind: string;
}

export interface ProgramView {
  codeSize: number;
  dataSize: number;
  code: CodeLineView[];
  data: DataLineView[];
  symbols: SymbolView[];
}

export interface StatsView {
  loads: number;
  stores: number;
  rawStalls: number;
  wawStalls: number;
  warStalls: number;
  structuralStalls: number;
  branchTakenStalls: number;
  branchMispredictionStalls: number;
  codeSize: number;
  dataSize: number;
  cpi: number;
}

export interface RegView {
  name: string;
  value: string;
  source: string;
}

export interface FRegView {
  name: string;
  bits: string;
  value: number;
  source: string;
}

export interface StageSlot {
  active: boolean;
  addr: number;
  mnemonic: string;
}

export interface PipeView {
  if: StageSlot;
  id: StageSlot;
  ex: StageSlot;
  add: StageSlot[];
  mul: StageSlot[];
  div: StageSlot;
  mem: StageSlot;
  wb: StageSlot;
}

export interface DataWordView {
  addr: number;
  value: string;
  double: number;
  written: boolean;
  label?: string;
  text: string;
}

export interface HistCellView {
  stage: string;
  cause?: string;
}

export interface HistEntryView {
  addr: number;
  mnemonic: string;
  startCycle: number;
  cells: HistCellView[];
}

export interface ScreenView {
  width: number;
  height: number;
  drawn: boolean;
  pixels: string;
}

export interface EventLogEntryView {
  cycle: number;
  code: string;
  stage?: string;
  reg?: string;
}

export interface TimeTravelView {
  position: number;
  length: number;
  cycle: number;
  lastCycle: number;
}

export interface SnapshotView {
  config: Config;
  loaded: boolean;
  status: string;
  inputKind?: string;
  cycles: number;
  instructions: number;
  stats: StatsView;
  messages: Message[];
  pc: number;
  regs: RegView[];
  fregs: FRegView[];
  fpcc: boolean;
  breakpoints: number[];
  predicted: number[];
  pipeline: PipeView;
  data: DataWordView[];
  history: HistEntryView[];
  terminal: string;
  screen: ScreenView;
  eventLog: EventLogEntryView[];
  timeTravel: TimeTravelView;
}

export function labelMap(t: SymbolEntry[]): Map<number, string> {
  const m = new Map<number, string>();
  for (const sy of t) {
    if (!m.has(sy.value)) {
      m.set(sy.value, new TextDecoder().decode(sy.symb));
    }
  }
  return m;
}

export function trimPad(s: string): string {
  return s.replace(/\s+$/, '');
}

export function sourceName(src: number): string {
  if (src <= nOT_AVAILABLE) return 'na';
  if (src === fROM_REGISTER) return 'reg';
  if (src === fROM_MEM) return 'mem';
  if (src === fROM_EX) return 'ex';
  if (src === fROM_ID) return 'id';
  if (src === fROM_ADD) return 'add';
  if (src === fROM_MUL) return 'mul';
  if (src === fROM_DIV) return 'div';
  return 'na';
}

export function finite(f: number): number {
  if (Number.isNaN(f) || !Number.isFinite(f)) {
    return 0; // JSON cannot carry NaN/Inf
  }
  return f;
}

export function stageName(stage: number, sub: number): string {
  switch (stage) {
    case stIFETCH:
      return 'IF';
    case stIDECODE:
      return 'ID';
    case stINTEX:
      return 'EX';
    case stADDEX:
      return `A${sub}`;
    case stMULEX:
      return `M${sub}`;
    case stDIVEX:
      return 'DIV';
    case stMEMORY:
      return 'MEM';
    case stWRITEB:
      return 'WB';
  }
  return '';
}

export function causeName(c: number): string {
  switch (c) {
    case RAW:
      return 'raw';
    case WAW:
      return 'waw';
    case WAR:
      return 'war';
    case STRUCTURAL:
      return 'structural';
    case BRANCH_TAKEN_STALL:
      return 'branch_taken';
    case BRANCH_MISPREDICTED_STALL:
      return 'branch_mispredicted';
  }
  return '';
}

export function getProgramView(s: Sim): ProgramView {
  const p: ProgramView = {
    codeSize: s.CODESIZE,
    dataSize: s.DATASIZE,
    code: [],
    data: [],
    symbols: [],
  };
  const cl = labelMap(s.codeTable);
  const dl = labelMap(s.dataTable);

  for (let i = 0; i < s.CODESIZE / 4; i++) {
    const a = 4 * i;
    p.code.push({
      addr: a,
      word: pack32(s.cpu.code, a).toString(16).padStart(8, '0'),
      text: trimPad(s.codelines[i] || ''),
      label: cl.get(a),
      line: s.codelinenumbers[i] || undefined,
      used: (s.codelines[i] || '') !== '',
    });
  }

  for (let i = 0; i < s.DATASIZE / 8; i++) {
    const a = 8 * i;
    p.data.push({
      addr: a,
      text: trimPad(s.datalines[i] || ''),
      label: dl.get(a),
    });
  }

  for (const sy of s.codeTable) {
    p.symbols.push({
      name: new TextDecoder().decode(sy.symb),
      addr: sy.value,
      kind: 'code',
    });
  }

  for (const sy of s.dataTable) {
    p.symbols.push({
      name: new TextDecoder().decode(sy.symb),
      addr: sy.value,
      kind: 'data',
    });
  }

  return p;
}

// El motor registra un atasco en el ciclo en que lo detecta, pero la grilla de
// ciclos muestra su efecto en la columna siguiente (la instrucción permanece
// detenida durante ese ciclo). La bitácora usa el mismo ciclo visible que la
// grilla para que el salto desde un evento caiga sobre el atasco real.
function eventCycleForView(event: SimEventLogEntry, cycles: number): number {
  if (!event.code.endsWith('_stall')) return event.cycle;
  return Math.min(event.cycle + 1, cycles);
}

export function getSnapshotView(s: Sim): SnapshotView {
  const cpu = s.cpu;
  const sn: SnapshotView = {
    config: s.cfg,
    loaded: s.loaded,
    status: s.runStatus(),
    cycles: s.cycles,
    instructions: s.instructions,
    messages: s.messages(),
    pc: cpu.PC,
    fpcc: cpu.fp_cc,
    breakpoints: [],
    predicted: [],
    terminal: new TextDecoder().decode(cpu.Terminal),
    eventLog: s.eventLog
      .filter((event) => event.cycle <= s.cycles)
      .slice(-500)
      .map((event) => ({ ...event, cycle: eventCycleForView(event, s.cycles) })),
    timeTravel: s.timeTravelInfo(),
    stats: {
      loads: s.loads,
      stores: s.stores,
      rawStalls: s.rawStalls,
      wawStalls: s.wawStalls,
      warStalls: s.warStalls,
      structuralStalls: s.structuralStalls,
      branchTakenStalls: s.branchTakenStalls,
      branchMispredictionStalls: s.branchMispredictStalls,
      codeSize: s.codeptr,
      dataSize: s.dataptr,
      cpi: s.instructions > 0 ? s.cycles / s.instructions : 0,
    },
    regs: [],
    fregs: [],
    pipeline: {
      if: { active: false, addr: 0, mnemonic: '' },
      id: { active: false, addr: 0, mnemonic: '' },
      ex: { active: false, addr: 0, mnemonic: '' },
      add: [],
      mul: [],
      div: { active: false, addr: 0, mnemonic: '' },
      mem: { active: false, addr: 0, mnemonic: '' },
      wb: { active: false, addr: 0, mnemonic: '' },
    },
    data: [],
    history: [],
    screen: {
      width: gSXY,
      height: gSXY,
      drawn: cpu.drawit,
      pixels: '',
    },
  };

  if (!s.loaded) {
    sn.status = 'idle';
  }

  if (cpu.keyboard === 1) {
    sn.inputKind = 'number';
  } else if (cpu.keyboard === 2) {
    sn.inputKind = 'char';
  }

  for (let i = 0; i < 32; i++) {
    sn.regs.push({
      name: registerName(i, s.cfg.registersAsNumbers),
      value: toHex64(cpu.rreg[i].val),
      source: sourceName(cpu.rreg[i].source),
    });
  }

  for (let i = 0; i < 32; i++) {
    const r = cpu.rreg[i + 32];
    sn.fregs.push({
      name: `F${i}`,
      bits: toHex64(r.val),
      value: finite(f64(r.val)),
      source: sourceName(r.source),
    });
  }

  for (let a = 0; a < cpu.cstat.length; a += 4) {
    if ((cpu.cstat[a] & 1) !== 0) {
      sn.breakpoints.push(a);
    }
    if ((cpu.cstat[a] & 2) !== 0) {
      sn.predicted.push(a);
    }
  }

  const p = s.pipe;
  const slot = (active: boolean, ir: number): StageSlot => ({
    active,
    addr: ir,
    mnemonic: s.mnem(ir),
  });

  sn.pipeline = {
    if: slot(p.active, cpu.PC),
    id: slot(p.if_id.active, p.if_id.IR),
    ex: slot(p.integer.active, p.integer.IR),
    div: slot(p.div.active, p.div.IR),
    mem: slot(p.ex_mem.active, p.ex_mem.IR),
    wb: slot(p.mem_wb.active, p.mem_wb.IR),
    add: [],
    mul: [],
  };

  for (let i = 0; i < s.ADD_LATENCY; i++) {
    sn.pipeline.add.push(slot(p.a[i].active, p.a[i].IR));
  }
  for (let i = 0; i < s.MUL_LATENCY; i++) {
    sn.pipeline.mul.push(slot(p.m[i].active, p.m[i].IR));
  }

  const dl = labelMap(s.dataTable);
  for (let i = 0; i < s.DATASIZE / 8; i++) {
    const a = 8 * i;
    const v = pack(cpu.data, a);
    let w = false;
    for (let k = 0; k < 8; k++) {
      if (cpu.dstat[a + k] !== 0) {
        w = true;
      }
    }
    sn.data.push({
      addr: a,
      value: toHex64(v),
      double: finite(f64(v)),
      written: w,
      label: dl.get(a),
      text: trimPad(s.datalines[i] || ''),
    });
  }

  const h = s.hist;
  for (let i = 0; i < h.n(); i++) {
    const st = h.start(i);
    const addr = h.ir(i);
    const idx = Math.floor(addr / 4);
    let mnemonic = idx < s.assembly.length ? s.assembly[idx] : '';
    if (mnemonic === '' && addr + 3 < cpu.code.length) {
      const word = pack32(cpu.code, addr);
      mnemonic = word === 0 ? 'nop' : `0x${word.toString(16).padStart(8, '0')}`;
    }
    const e: HistEntryView = {
      addr,
      mnemonic,
      startCycle: st,
      cells: [],
    };
    // `cycles` es 1-based y `startCycle` 0-based: la fila muestra los ciclos
    // transcurridos, sin agregar una celda del ciclo siguiente.
    for (let j = 0; j < s.cycles - st && j < recStatus; j++) {
      const [stg, sub, c] = h.get(i, j);
      // La instrucción ya salió del pipeline: no agregar celdas vacías
      // hasta el ciclo actual (eso inflaba el snapshot en programas largos).
      if (stg === 0) break;
      const cell: HistCellView = {
        stage: stageName(stg, sub),
      };
      const cName = causeName(c);
      if (cName) {
        cell.cause = cName;
      }
      e.cells.push(cell);
    }
    sn.history.push(e);
  }

  const pix = new Uint8Array(gSXY * gSXY * 3);
  let pIdx = 0;
  for (let row = 0; row < gSXY; row++) {
    const y = gSXY - 1 - row;
    for (let x = 0; x < gSXY; x++) {
      const c = cpu.screen[gSXY * y + x]; // COLORREF 0x00BBGGRR
      pix[pIdx++] = c & 0xff;
      pix[pIdx++] = (c >>> 8) & 0xff;
      pix[pIdx++] = (c >>> 16) & 0xff;
    }
  }
  // Convert binary pix array to base64
  let binaryStr = '';
  for (let i = 0; i < pix.length; i++) {
    binaryStr += String.fromCharCode(pix[i]);
  }
  sn.screen.pixels = btoa(binaryStr);

  return sn;
}
