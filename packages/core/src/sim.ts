// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Core simulator orchestrator, ported from the non-UI logic of the original
// WinMIPS64 C++ document/view classes (WinMIPS64Doc.cpp / IOView.cpp).

import {
  type Config,
  DEFAULT_CONFIG,
  type Message,
  type OkResult,
  type RunResult,
  type StepResult,
  type StepStatus,
  type StoppedBy,
} from './api-types';
import { type AsmError, type AssemblerState, openit } from './asm';
import { type FlatHist, type HistStore, histClear, UIHist, updateHistory } from './history';
import { cAtof, cAtoi64, f64, formatCf, u64 } from './int64';
import { initPipeline, initProcessor, pack, pack32, unpack } from './memory';
import { clockTick } from './pipeline';
import {
  BRANCH_MISPREDICTED_STALL,
  BRANCH_TAKEN_STALL,
  colWHITE,
  cpuRUNNING,
  createPipeline,
  createProcessor,
  createResult,
  DATA_ERR,
  DATA_MISALIGNED,
  DIVIDE_BY_ZERO,
  type ExMEMReg,
  fROM_REGISTER,
  gSXY,
  HALTED,
  type IdEXReg,
  type IfIDReg,
  INTEGER_OVERFLOW,
  LOADS,
  type MemWBReg,
  maxAddLatency,
  maxCodeBits,
  maxDataBits,
  maxDivLatency,
  maxMulLatency,
  minAddLatency,
  minCodeBits,
  minDataBits,
  minDivLatency,
  minMulLatency,
  NO_SUCH_CODE_MEMORY,
  NO_SUCH_DATA_MEMORY,
  OK,
  type Pipeline,
  type Processor,
  RAW,
  type Result,
  STALLED,
  STORES,
  STRUCTURAL,
  type SymbolEntry,
  UNPREDICTABLE_DELAY_SLOT,
  UNPREDICTABLE_DIVISION,
  WAITING_FOR_INPUT,
  WAR,
  WAW,
  wRITTEN,
} from './types';
import { getProgramView, getSnapshotView, type ProgramView, type SnapshotView } from './view';

export const DefaultHistoryCap = 200;
export const DefaultSnapshotCap = 10_000;
// 1 = restaurar la pantalla exacta. Valores mayores ahorran memoria a costa de
// mostrar una pantalla levemente anterior al ciclo restaurado.
export const DefaultScreenSnapshotStride = 1;

export interface SimEventLogEntry {
  cycle: number;
  code: string;
  stage?: string;
  reg?: string;
}

export interface TimeTravelInfo {
  position: number;
  length: number;
  cycle: number;
  lastCycle: number;
}

interface RegisterSnapshot {
  rvals: BigUint64Array;
  rsources: Uint8Array;
  wvals: BigUint64Array;
  wsources: Uint8Array;
}

type ProcessorSnapshot = Omit<Processor, 'rreg' | 'wreg'>;

interface SimSnapshot {
  cpu: ProcessorSnapshot;
  regs: RegisterSnapshot;
  pipe: Pipeline;
  historyEntries: number;
  cycles: number;
  instructions: number;
  loads: number;
  stores: number;
  branchTakenStalls: number;
  branchMispredictStalls: number;
  rawStalls: number;
  wawStalls: number;
  warStalls: number;
  structuralStalls: number;
  stalls: number;
  restart: boolean;
  ioLine: number[];
  lastMsgs: Message[];
  lastRes: Result;
}

export function validateConfig(c: Config): string | null {
  if (c.codeBits < minCodeBits || c.codeBits > maxCodeBits) {
    return `codeBits must be in ${minCodeBits}..${maxCodeBits}`;
  }
  if (c.dataBits < minDataBits || c.dataBits > maxDataBits) {
    return `dataBits must be in ${minDataBits}..${maxDataBits}`;
  }
  if (c.addLatency < minAddLatency || c.addLatency > maxAddLatency) {
    return `addLatency must be in ${minAddLatency}..${maxAddLatency}`;
  }
  if (c.mulLatency < minMulLatency || c.mulLatency > maxMulLatency) {
    return `mulLatency must be in ${minMulLatency}..${maxMulLatency}`;
  }
  if (c.divLatency < minDivLatency || c.divLatency > maxDivLatency) {
    return `divLatency must be in ${minDivLatency}..${maxDivLatency}`;
  }
  if (c.delaySlot && c.btb) {
    return 'delay slot and branch target buffer are mutually exclusive';
  }
  return null;
}

export function sanitizeConfig(c: Config): Config {
  const d: Config = { ...DEFAULT_CONFIG };
  if (c.codeBits >= minCodeBits && c.codeBits <= maxCodeBits) d.codeBits = c.codeBits;
  if (c.dataBits >= minDataBits && c.dataBits <= maxDataBits) d.dataBits = c.dataBits;
  if (c.addLatency >= minAddLatency && c.addLatency <= maxAddLatency) d.addLatency = c.addLatency;
  if (c.mulLatency >= minMulLatency && c.mulLatency <= maxMulLatency) d.mulLatency = c.mulLatency;
  if (c.divLatency >= minDivLatency && c.divLatency <= maxDivLatency) d.divLatency = c.divLatency;
  d.delaySlot = c.delaySlot;
  d.forwarding = c.forwarding;
  d.btb = c.btb && !c.delaySlot;
  d.registersAsNumbers = c.registersAsNumbers;
  return d;
}

export function messageText(m: Message): string {
  switch (m.code) {
    case 'raw_stall':
      return `RAW Stall in ${m.stage} (${m.reg})`;
    case 'waw_stall':
      return `WAW Stall in ${m.stage} (${m.reg})`;
    case 'war_stall':
      return `WAR Stall in ${m.stage} (${m.reg})`;
    case 'branch_taken_stall':
      return 'Branch Taken Stall';
    case 'branch_mispredicted_stall':
      return 'Branch Misprediction Stall';
    case 'structural_stall':
      return `Structural Stall in ${m.stage}`;
    case 'no_such_code_memory':
      return 'No such code memory!';
    case 'integer_overflow':
      return 'Integer overflow!';
    case 'divide_by_zero':
      return 'Division by Zero in DIV!';
    case 'uninitialized_memory':
      return 'Uninitialised memory in MEM!';
    case 'no_such_data_memory':
      return 'No such data memory!';
    case 'data_misaligned':
      return 'Fatal Error - misaligned memory LOAD/STORE!';
    case 'waiting_input':
      return 'Waiting for input';
  }
  return m.code;
}

export class Sim {
  cfg: Config;
  CODESIZE = 0;
  DATASIZE = 0;
  ADD_LATENCY = 4;
  MUL_LATENCY = 7;
  DIV_LATENCY = 24;

  cpu: Processor;
  pipe: Pipeline;

  codelines: string[] = [];
  codelinenumbers: number[] = [];
  datalines: string[] = [];
  assembly: string[] = [];
  mnemonic: string[] = [];

  codeTable: SymbolEntry[] = [];
  dataTable: SymbolEntry[] = [];
  codeptr = 0;
  dataptr = 0;
  CODEORDATA = 0;

  cycles = 0;
  instructions = 0;
  loads = 0;
  stores = 0;
  branchTakenStalls = 0;
  branchMispredictStalls = 0;
  rawStalls = 0;
  wawStalls = 0;
  warStalls = 0;
  structuralStalls = 0;

  multi = 5;
  stalls = 0;
  restart = false;

  hist: UIHist;
  histCap: number;
  trace: FlatHist | null = null;

  ioLine: number[] = [];
  loaded = false;
  source = '';
  haveSrc = false;
  lastMsgs: Message[] = [];
  lastRes: Result;

  eventLog: SimEventLogEntry[] = [];
  private snapshots: SimSnapshot[] = [];
  private snapshotCursor = 0;
  private snapshotCap = DefaultSnapshotCap;
  private screenSnapshotStride = DefaultScreenSnapshotStride;

  constructor(cfg: Config = DEFAULT_CONFIG, histCap = DefaultHistoryCap) {
    this.histCap = histCap;
    this.cfg = sanitizeConfig(cfg);
    this.cpu = createProcessor();
    this.pipe = createPipeline();
    this.lastRes = createResult();
    this.hist = new UIHist(this.histCap);
    this.setup(this.cfg);
    this.clearTimeTravel();
  }

  setHistoryCap(n: number): void {
    if (n < 2) n = 2;
    this.histCap = n;
    this.hist = new UIHist(n);
    histClear(this.hist);
  }

  setSnapshotCap(n: number): void {
    this.snapshotCap = Math.max(2, n);
    if (this.snapshots.length > this.snapshotCap) {
      this.snapshots.splice(0, this.snapshots.length - this.snapshotCap);
      this.snapshotCursor = this.snapshots.length - 1;
    }
  }

  setScreenSnapshotStride(n: number): void {
    this.screenSnapshotStride = Math.max(1, Math.trunc(n));
  }

  canStepBack(): boolean {
    return this.snapshotCursor > 0;
  }

  canStepForward(): boolean {
    return this.snapshotCursor + 1 < this.snapshots.length;
  }

  timeTravelInfo(): TimeTravelInfo {
    const current = this.snapshots[this.snapshotCursor];
    const last = this.snapshots[this.snapshots.length - 1];
    return {
      position: this.snapshotCursor,
      length: this.snapshots.length,
      cycle: current?.cycles ?? this.cycles,
      lastCycle: last?.cycles ?? this.cycles,
    };
  }

  private snapshotProcessor(
    cpu: Processor,
    previous?: ProcessorSnapshot,
    screenOverride?: Uint32Array,
  ): ProcessorSnapshot {
    const { rreg: _rreg, wreg: _wreg, ...rest } = cpu;
    return {
      ...rest,
      // El código no cambia durante la ejecución: se comparte entre snapshots.
      code: previous?.code ?? cpu.code.slice(),
      cstat: this.shareOrCopy(cpu.cstat, previous?.cstat),
      data: this.shareOrCopy(cpu.data, previous?.data),
      dstat: this.shareOrCopy(cpu.dstat, previous?.dstat),
      mm: this.shareOrCopy(cpu.mm, previous?.mm),
      screen: screenOverride ?? previous?.screen ?? cpu.screen.slice(),
      Terminal: this.shareOrCopy(cpu.Terminal, previous?.Terminal),
    };
  }

  private captureRegisters(cpu: Processor): RegisterSnapshot {
    const rvals = new BigUint64Array(64);
    const rsources = new Uint8Array(64);
    const wvals = new BigUint64Array(64);
    const wsources = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      rvals[i] = cpu.rreg[i].val;
      rsources[i] = cpu.rreg[i].source;
      wvals[i] = cpu.wreg[i].val;
      wsources[i] = cpu.wreg[i].source;
    }
    return { rvals, rsources, wvals, wsources };
  }

  private restoreRegisters(regs: RegisterSnapshot) {
    const rreg = Array.from({ length: 64 }, (_, i) => ({
      val: regs.rvals[i],
      source: regs.rsources[i],
    }));
    const wreg = Array.from({ length: 64 }, (_, i) => ({
      val: regs.wvals[i],
      source: regs.wsources[i],
    }));
    return { rreg, wreg };
  }

  private shareOrCopy<T extends Uint8Array | Uint32Array>(current: T, previous: T | undefined): T {
    if (previous && previous.length === current.length) {
      let same = true;
      for (let i = 0; i < current.length; i++) {
        if (current[i] !== previous[i]) {
          same = false;
          break;
        }
      }
      if (same) return previous;
    }
    return current.slice() as T;
  }

  private cloneIfId(reg: IfIDReg): IfIDReg {
    return { ...reg, ins: { ...reg.ins } };
  }

  private cloneIdEx(reg: IdEXReg): IdEXReg {
    return { ...reg, ins: { ...reg.ins } };
  }

  private clonePipeline(pipe: Pipeline): Pipeline {
    return {
      ...pipe,
      if_id: this.cloneIfId(pipe.if_id),
      integer: this.cloneIdEx(pipe.integer),
      m: pipe.m.map((reg) => this.cloneIdEx(reg)),
      a: pipe.a.map((reg) => this.cloneIdEx(reg)),
      div: this.cloneIdEx(pipe.div),
      ex_mem: { ...pipe.ex_mem, ins: { ...pipe.ex_mem.ins } } as ExMEMReg,
      mem_wb: { ...pipe.mem_wb, ins: { ...pipe.mem_wb.ins } } as MemWBReg,
    };
  }

  private cloneResult(result: Result): Result {
    return {
      ...result,
      ADDER: result.ADDER.slice(),
      MULTIPLIER: result.MULTIPLIER.slice(),
    };
  }

  private captureSnapshot(): SimSnapshot {
    const previous = this.snapshots[this.snapshots.length - 1];
    const previousCpu = previous?.cpu;
    const captureScreen =
      !previousCpu ||
      this.screenSnapshotStride <= 1 ||
      this.cycles % this.screenSnapshotStride === 0;
    const screen = captureScreen
      ? this.shareOrCopy(this.cpu.screen, previousCpu?.screen)
      : previousCpu.screen;
    return {
      cpu: this.snapshotProcessor(this.cpu, previousCpu, screen),
      regs: this.captureRegisters(this.cpu),
      pipe: this.clonePipeline(this.pipe),
      historyEntries: this.hist.entries,
      cycles: this.cycles,
      instructions: this.instructions,
      loads: this.loads,
      stores: this.stores,
      branchTakenStalls: this.branchTakenStalls,
      branchMispredictStalls: this.branchMispredictStalls,
      rawStalls: this.rawStalls,
      wawStalls: this.wawStalls,
      warStalls: this.warStalls,
      structuralStalls: this.structuralStalls,
      stalls: this.stalls,
      restart: this.restart,
      ioLine: [...this.ioLine],
      lastMsgs: this.lastMsgs.map((message) => ({ ...message })),
      lastRes: this.cloneResult(this.lastRes),
    };
  }

  private restoreSnapshot(snapshot: SimSnapshot): void {
    const { rreg, wreg } = this.restoreRegisters(snapshot.regs);
    this.cpu = {
      ...snapshot.cpu,
      code: snapshot.cpu.code.slice(),
      cstat: snapshot.cpu.cstat.slice(),
      data: snapshot.cpu.data.slice(),
      dstat: snapshot.cpu.dstat.slice(),
      mm: snapshot.cpu.mm.slice(),
      screen: snapshot.cpu.screen.slice(),
      Terminal: snapshot.cpu.Terminal.slice(),
      rreg,
      wreg,
    };
    this.pipe = this.clonePipeline(snapshot.pipe);
    this.hist.entries = snapshot.historyEntries;
    this.cycles = snapshot.cycles;
    this.instructions = snapshot.instructions;
    this.loads = snapshot.loads;
    this.stores = snapshot.stores;
    this.branchTakenStalls = snapshot.branchTakenStalls;
    this.branchMispredictStalls = snapshot.branchMispredictStalls;
    this.rawStalls = snapshot.rawStalls;
    this.wawStalls = snapshot.wawStalls;
    this.warStalls = snapshot.warStalls;
    this.structuralStalls = snapshot.structuralStalls;
    this.stalls = snapshot.stalls;
    this.restart = snapshot.restart;
    this.ioLine = [...snapshot.ioLine];
    this.lastMsgs = snapshot.lastMsgs.map((message) => ({ ...message }));
    this.lastRes = this.cloneResult(snapshot.lastRes);
  }

  private recordSnapshot(): void {
    this.snapshots.push(this.captureSnapshot());
    if (this.snapshots.length > this.snapshotCap) {
      this.snapshots.shift();
    }
    this.snapshotCursor = this.snapshots.length - 1;
  }

  clearTimeTravel(): void {
    this.snapshots = [];
    this.snapshotCursor = 0;
    this.recordSnapshot();
  }

  private truncateFuture(): void {
    if (this.snapshotCursor + 1 >= this.snapshots.length) return;
    this.snapshots.length = this.snapshotCursor + 1;
    this.eventLog = this.eventLog.filter((event) => event.cycle <= this.cycles);
    this.lastMsgs = [];
  }

  stepBack(): boolean {
    if (!this.canStepBack()) return false;
    this.snapshotCursor--;
    this.restoreSnapshot(this.snapshots[this.snapshotCursor]);
    return true;
  }

  stepForward(): boolean {
    if (!this.canStepForward()) return false;
    this.snapshotCursor++;
    this.restoreSnapshot(this.snapshots[this.snapshotCursor]);
    return true;
  }

  goToSnapshot(index: number): boolean {
    if (index < 0 || index >= this.snapshots.length) return false;
    this.snapshotCursor = index;
    this.restoreSnapshot(this.snapshots[this.snapshotCursor]);
    return true;
  }

  goToCycle(cycle: number): boolean {
    const index = this.snapshots.findIndex((snapshot) => snapshot.cycles === cycle);
    return index >= 0 ? this.goToSnapshot(index) : false;
  }

  private setup(cfg: Config): void {
    this.cfg = cfg;
    this.CODESIZE = 1 << cfg.codeBits;
    this.DATASIZE = 1 << cfg.dataBits;
    this.ADD_LATENCY = cfg.addLatency;
    this.MUL_LATENCY = cfg.mulLatency;
    this.DIV_LATENCY = cfg.divLatency;

    initProcessor(this.cpu, this.CODESIZE, this.DATASIZE);
    initPipeline(this.pipe, this.ADD_LATENCY, this.MUL_LATENCY, this.DIV_LATENCY);

    this.codelines = new Array(this.CODESIZE / 4).fill('');
    this.codelinenumbers = new Array(this.CODESIZE / 4).fill(0);
    this.assembly = new Array(this.CODESIZE / 4).fill('');
    this.mnemonic = new Array(this.CODESIZE / 4).fill('');
    this.datalines = new Array(this.DATASIZE / 8).fill('');

    this.clear();
    this.loaded = false;
    this.lastMsgs = [];
  }

  histStores(f: (h: HistStore) => void): void {
    f(this.hist);
    if (this.trace !== null) {
      f(this.trace);
    }
  }

  clear(): void {
    this.cycles = 0;
    this.instructions = 0;
    this.loads = 0;
    this.stores = 0;
    this.branchTakenStalls = 0;
    this.branchMispredictStalls = 0;
    this.rawStalls = 0;
    this.wawStalls = 0;
    this.warStalls = 0;
    this.structuralStalls = 0;
    this.cpu.PC = 0;
    this.histStores(histClear);
    this.eventLog = [];
    this.multi = 5;
    this.stalls = 0;
  }

  onFileReset(): void {
    initPipeline(this.pipe, this.ADD_LATENCY, this.MUL_LATENCY, this.DIV_LATENCY);
    this.cpu.PC = 0;
    for (let i = 0; i < 64; i++) {
      this.cpu.rreg[i].val = 0n;
      this.cpu.wreg[i].val = 0n;
      this.cpu.rreg[i].source = fROM_REGISTER;
      this.cpu.wreg[i].source = fROM_REGISTER;
    }
    this.cpu.cstat.fill(0);
    this.cpu.status = cpuRUNNING;
    this.clear();
    this.cpu.mm.fill(0);
    this.cpu.screen.fill(colWHITE);
    this.cpu.Terminal = new Uint8Array(0);
    this.cpu.nlines = 0;
    this.cpu.drawit = false;
    this.cpu.keyboard = 0;
    this.cpu.fp_cc = false;
    this.lastMsgs = [];
    this.ioLine = [];
  }

  onFullReset(): void {
    this.datalines.fill('');
    this.cpu.data.fill(0);
    this.cpu.dstat.fill(0);
    this.onFileReset();
  }

  openfile(src: string | null): [number, AsmError[]] {
    this.onFileReset();
    this.cpu.data.fill(0);
    this.cpu.dstat.fill(0);
    this.cpu.code.fill(0);
    this.cpu.cstat.fill(0);
    this.cpu.mm.fill(0);
    this.cpu.screen.fill(colWHITE);
    this.cpu.Terminal = new Uint8Array(0);
    this.cpu.nlines = 0;
    this.cpu.drawit = false;
    this.cpu.keyboard = 0;
    this.codelines.fill('');
    this.codelinenumbers.fill(0);
    this.assembly.fill('');
    this.mnemonic.fill('');
    this.datalines.fill('');

    if (src === null) {
      return [1, []];
    }

    const state: AssemblerState = {
      CODEORDATA: this.CODEORDATA,
      codeptr: this.codeptr,
      dataptr: this.dataptr,
      CODESIZE: this.CODESIZE,
      DATASIZE: this.DATASIZE,
      codeTable: this.codeTable,
      dataTable: this.dataTable,
      codelines: this.codelines,
      codelinenumbers: this.codelinenumbers,
      datalines: this.datalines,
      assembly: this.assembly,
      mnemonic: this.mnemonic,
      declaredGlobals: [],
      scope: '',
      currentLineNumber: 0,
      currentLine: '',
      cpu: this.cpu,
    };

    const res = openit(state, src);
    this.codeTable = state.codeTable;
    this.dataTable = state.dataTable;
    this.codeptr = state.codeptr;
    this.dataptr = state.dataptr;
    return res;
  }

  setConfig(cfg: Config): string | null {
    const err = validateConfig(cfg);
    if (err !== null) return err;
    const old = this.cfg;
    if (
      cfg.codeBits !== old.codeBits ||
      cfg.dataBits !== old.dataBits ||
      cfg.addLatency !== old.addLatency ||
      cfg.mulLatency !== old.mulLatency ||
      cfg.divLatency !== old.divLatency
    ) {
      this.setup(cfg);
      if (this.haveSrc) {
        this.load(this.source);
      }
      return null;
    }
    this.cfg = { ...cfg };
    if (
      cfg.forwarding !== old.forwarding ||
      cfg.delaySlot !== old.delaySlot ||
      cfg.btb !== old.btb
    ) {
      this.onFileReset();
      this.clearTimeTravel();
    }
    return null;
  }

  load(src: string): AsmError[] {
    this.source = src;
    this.haveSrc = true;
    const [res, errs] = this.openfile(src);
    this.loaded = res === 0;
    this.clearTimeTravel();
    if (res !== 0 && errs.length === 0) {
      return [{ line: 0, code: 'syntax', text: '' }];
    }
    return errs;
  }

  reset(full: boolean): OkResult {
    if (full) {
      this.onFullReset();
    } else {
      this.onFileReset();
    }
    this.clearTimeTravel();
    return { ok: true };
  }

  private regLabel(r: number): string {
    if (r < 32) return `R${r.toString()}`;
    return `F${(r - 32).toString()}`;
  }

  private checkStalls(status: number, stage: string, rawreg: number, msgs: Message[]): Message[] {
    switch (status) {
      case RAW:
        this.rawStalls++;
        msgs.push({ code: 'raw_stall', stage, reg: this.regLabel(rawreg) });
        break;
      case WAW:
        this.wawStalls++;
        msgs.push({ code: 'waw_stall', stage, reg: this.regLabel(rawreg) });
        break;
      case WAR:
        this.warStalls++;
        msgs.push({ code: 'war_stall', stage, reg: this.regLabel(rawreg) });
        break;
    }
    return msgs;
  }

  processResult(r: Result): Message[] {
    let msgs: Message[] = [];
    if (r.WB === OK || r.WB === HALTED) {
      this.instructions++;
    }
    if (!this.cfg.delaySlot && r.ID === BRANCH_TAKEN_STALL) {
      this.branchTakenStalls++;
      msgs.push({ code: 'branch_taken_stall' });
    }
    if (r.ID === BRANCH_MISPREDICTED_STALL) {
      this.branchMispredictStalls++;
      msgs.push({ code: 'branch_mispredicted_stall' });
    }
    if (r.MEM === LOADS || r.MEM === DATA_ERR) {
      this.loads++;
    }
    if (r.MEM === STORES) {
      this.stores++;
    }

    msgs = this.checkStalls(r.ID, 'ID', r.idrr, msgs);
    msgs = this.checkStalls(r.EX, 'EX', r.exrr, msgs);
    msgs = this.checkStalls(r.ADDER[0], 'ADD', r.addrr, msgs);
    msgs = this.checkStalls(r.MULTIPLIER[0], 'MUL', r.mulrr, msgs);
    msgs = this.checkStalls(r.DIVIDER, 'DIV', r.divrr, msgs);
    msgs = this.checkStalls(r.MEM, 'MEM', r.memrr, msgs);

    if (r.MEM !== RAW) {
      const st = (v: number, stage: string) => {
        if (v === STALLED) {
          this.structuralStalls++;
          msgs.push({ code: 'structural_stall', stage });
        }
      };
      // QtMips64 no cuenta el STALLED de ID como estructural: es
      // backpressure de un atasco de datos en una etapa posterior.
      st(r.EX, 'EX');
      st(r.DIVIDER, 'FP-DIV');
      st(r.MULTIPLIER[this.MUL_LATENCY - 1], 'FP-MUL');
      st(r.ADDER[this.ADD_LATENCY - 1], 'FP-ADD');
    }

    if (r.IF === NO_SUCH_CODE_MEMORY) {
      msgs.push({ code: 'no_such_code_memory' });
    }
    if (r.ID === UNPREDICTABLE_DELAY_SLOT) {
      msgs.push({ code: 'unpredictable_delay_slot' });
    }
    if (r.EX === INTEGER_OVERFLOW) {
      msgs.push({ code: 'integer_overflow' });
    }
    if (r.DIVIDER === DIVIDE_BY_ZERO) {
      msgs.push({ code: 'divide_by_zero' });
    }
    if (r.DIVIDER === UNPREDICTABLE_DIVISION) {
      msgs.push({ code: 'unpredictable_division' });
    }
    if (r.MEM === DATA_ERR) {
      msgs.push({ code: 'uninitialized_memory' });
    }
    if (r.MEM === NO_SUCH_DATA_MEMORY) {
      msgs.push({ code: 'no_such_data_memory' });
    }
    if (r.MEM === DATA_MISALIGNED) {
      msgs.push({ code: 'data_misaligned' });
    }
    this.appendEvents(msgs);
    return msgs;
  }

  private appendEvents(msgs: Message[]): void {
    for (const message of msgs) {
      this.eventLog.push({
        cycle: this.cycles,
        code: message.code,
        stage: message.stage,
        reg: message.reg,
      });
    }
    if (this.eventLog.length > 5_000) {
      this.eventLog.splice(0, this.eventLog.length - 5_000);
    }
  }

  private isFatalResult(r: Result): boolean {
    return (
      r.IF === NO_SUCH_CODE_MEMORY ||
      r.ID === UNPREDICTABLE_DELAY_SLOT ||
      r.EX === INTEGER_OVERFLOW ||
      r.DIVIDER === UNPREDICTABLE_DIVISION ||
      r.MEM === NO_SUCH_DATA_MEMORY ||
      r.MEM === DATA_MISALIGNED
    );
  }

  updateIO(): number {
    const cpu = this.cpu;
    const fn = pack32(cpu.mm, 0);
    let status = 0;
    if (fn === 0) {
      return status;
    }
    const fp = pack(cpu.mm, 8);
    const enc = new TextEncoder();

    const appendTerminal = (text: string | Uint8Array) => {
      const bytes = typeof text === 'string' ? enc.encode(text) : text;
      const combined = new Uint8Array(cpu.Terminal.length + bytes.length);
      combined.set(cpu.Terminal);
      combined.set(bytes, cpu.Terminal.length);
      cpu.Terminal = combined;
    };

    switch (fn) {
      case 1:
        appendTerminal(`${fp.toString()}\n`);
        break;
      case 2:
        appendTerminal(`${BigInt.asIntN(64, fp).toString()}\n`);
        break;
      case 3:
        appendTerminal(`${formatCf(f64(fp))}\n`);
        break;
      case 4:
        if (fp < BigInt(cpu.datasize)) {
          const start = Number(fp);
          const out: number[] = [];
          for (let i = start; i < cpu.data.length && cpu.data[i] !== 0; i++) {
            out.push(cpu.data[i]);
          }
          appendTerminal(new Uint8Array(out));
        }
        break;
      case 5: {
        const y = Number((fp >> 32n) & 255n);
        const x = Number((fp >> 40n) & 255n);
        cpu.drawit = true;
        if (x < gSXY && y < gSXY) {
          cpu.screen[gSXY * y + x] = Number(fp & 0xffffffffn) >>> 0;
        }
        break;
      }
      case 6:
        cpu.Terminal = new Uint8Array(0);
        cpu.nlines = 0;
        break;
      case 7:
        cpu.screen.fill(colWHITE);
        cpu.drawit = false;
        break;
      case 8:
        cpu.keyboard = 1;
        status = 1;
        break;
      case 9:
        cpu.keyboard = 2;
        status = 1;
        break;
    }

    let nlines = 0;
    let ncols = 0;
    for (let i = 0; i < cpu.Terminal.length; i++) {
      if (cpu.Terminal[i] === 10) {
        // '\n'
        nlines++;
        ncols = 0;
      } else {
        ncols++;
      }
    }
    cpu.nlines = nlines;
    cpu.ncols = ncols;
    cpu.mm[0] = 0;
    cpu.mm[1] = 0;
    cpu.mm[2] = 0;
    cpu.mm[3] = 0;
    return status;
  }

  oneCycle(): number {
    if (this.cpu.status === HALTED) {
      return HALTED;
    }
    const res = createResult();
    const status = clockTick(
      this.pipe,
      this.cpu,
      this.cfg.forwarding,
      this.cfg.delaySlot,
      this.cfg.btb,
      res,
    );
    this.cycles = (this.cycles + 1) >>> 0;
    this.lastMsgs = this.processResult(res);

    if (res.MEM !== RAW) {
      if (res.ID === STALLED) res.ID = STRUCTURAL;
      if (res.EX === STALLED) res.EX = STRUCTURAL;
      if (res.DIVIDER === STALLED) res.DIVIDER = STRUCTURAL;
      if (res.MULTIPLIER[this.MUL_LATENCY - 1] === STALLED) {
        res.MULTIPLIER[this.MUL_LATENCY - 1] = STRUCTURAL;
      }
      if (res.ADDER[this.ADD_LATENCY - 1] === STALLED) {
        res.ADDER[this.ADD_LATENCY - 1] = STRUCTURAL;
      }
    }

    this.histStores((h) => updateHistory(h, this.pipe, this.cpu, res, this.cycles));
    this.lastRes = res;

    if (this.isFatalResult(res)) {
      this.cpu.status = HALTED;
      return HALTED;
    }

    if (this.updateIO() !== 0) {
      this.appendEvents([{ code: 'waiting_input' }]);
      return WAITING_FOR_INPUT;
    }
    if (status === HALTED) {
      this.cpu.status = HALTED;
      return HALTED;
    }
    return status;
  }

  runStatus(): StepStatus {
    if (this.cpu.status === HALTED) return 'halted';
    if (this.cpu.keyboard !== 0) return 'waiting_input';
    return 'ok';
  }

  messages(): Message[] {
    const m: Message[] = [...this.lastMsgs];
    if (this.cpu.keyboard !== 0) {
      m.push({ code: 'waiting_input' });
    }
    return m;
  }

  cycle(): number {
    if (this.cpu.status === HALTED) return HALTED;
    const ret = this.oneCycle();
    this.recordSnapshot();
    if (ret === HALTED && this.cpu.status === HALTED && this.lastMsgs.length === 0) {
      this.lastMsgs = [];
    }
    return ret;
  }

  step(): StepResult {
    if (!this.loaded || this.cpu.keyboard !== 0) {
      return { status: this.runStatus(), messages: this.messages() };
    }
    if (this.cpu.status === HALTED) {
      this.lastMsgs = [];
    } else {
      this.truncateFuture();
    }
    this.cycle();
    return { status: this.runStatus(), messages: this.messages() };
  }

  stepN(n: number): StepResult {
    if (!this.loaded || this.cpu.keyboard !== 0) {
      return { status: this.runStatus(), messages: this.messages() };
    }
    if (n < 1) n = 1;
    if (this.cpu.status === HALTED) {
      this.lastMsgs = [];
    } else {
      this.truncateFuture();
    }
    let status = 0;
    for (let i = 0; i < n - 1; i++) {
      status = this.cycle();
      if (status !== 0) break;
    }
    if (status === 0) {
      this.cycle();
    }
    return { status: this.runStatus(), messages: this.messages() };
  }

  runTo(maxCycles: number): RunResult {
    if (!this.loaded) {
      return { cycles: 0, status: this.runStatus(), stoppedBy: 'error', messages: this.messages() };
    }
    if (this.cpu.keyboard !== 0) {
      return { cycles: 0, status: this.runStatus(), stoppedBy: 'input', messages: this.messages() };
    }
    if (maxCycles < 1) maxCycles = 1;
    if (this.cpu.status === HALTED) {
      this.lastMsgs = [];
    } else {
      this.truncateFuture();
    }
    let lapsed = 0;
    let status = 0;
    let stopped: StoppedBy | '' = '';
    while (true) {
      lapsed++;
      status = this.cycle();
      if (status !== 0) break;
      if (
        !(
          this.stalls !== 0 ||
          ((this.cpu.cstat[this.cpu.PC] & 1) === 0 && this.cpu.status !== HALTED)
        )
      ) {
        break;
      }
      if (lapsed >= maxCycles) {
        stopped = 'limit';
        break;
      }
    }
    this.restart = status === WAITING_FOR_INPUT;
    if (stopped === '') {
      if (status === WAITING_FOR_INPUT) {
        stopped = 'input';
      } else if (status === HALTED || this.cpu.status === HALTED) {
        stopped = 'halted';
      } else {
        stopped = 'breakpoint';
      }
    }
    return {
      cycles: lapsed,
      status: this.runStatus(),
      stoppedBy: stopped,
      messages: this.messages(),
    };
  }

  sendInput(text: string): OkResult {
    if (this.cpu.keyboard === 0) {
      throw new Error('not waiting for input');
    }
    const keys: number[] = [];
    for (let i = 0; i < text.length; i++) {
      keys.push(text.charCodeAt(i));
    }
    keys.push(13); // Enter
    for (const nChar of keys) {
      if (this.cpu.keyboard === 0) break;
      if (this.cpu.keyboard === 2) {
        // just take one character, do not echo
        this.cpu.mm[8] = nChar & 0xff;
        this.cpu.keyboard = 0;
      }
      if (this.cpu.keyboard === 1) {
        if (nChar === 13) {
          const ioStr = new TextDecoder().decode(new Uint8Array(this.ioLine));
          let v = 0n;
          if (ioStr.includes('.')) {
            v = u64(cAtof(ioStr));
          } else {
            v = BigInt.asUintN(64, cAtoi64(ioStr));
          }
          unpack(v, this.cpu.mm, 8);
          this.ioLine = [];
          const combined = new Uint8Array(this.cpu.Terminal.length + 1);
          combined.set(this.cpu.Terminal);
          combined[this.cpu.Terminal.length] = 10;
          this.cpu.Terminal = combined;
          this.cpu.keyboard = 0;
        } else if (nChar === 8) {
          // backspace
          if (this.ioLine.length > 0) {
            this.ioLine.pop();
            if (this.cpu.Terminal.length > 0) {
              this.cpu.Terminal = this.cpu.Terminal.subarray(0, this.cpu.Terminal.length - 1);
            }
            this.cpu.ncols--;
          }
        } else {
          this.ioLine.push(nChar);
          const combined = new Uint8Array(this.cpu.Terminal.length + 1);
          combined.set(this.cpu.Terminal);
          combined[this.cpu.Terminal.length] = nChar;
          this.cpu.Terminal = combined;
          this.cpu.ncols++;
        }
      }
    }
    return { ok: true };
  }

  toggleBreakpoint(addr: number): OkResult {
    const a = addr & ~3;
    if (a >= this.cpu.cstat.length) {
      return { ok: true };
    }
    if ((this.cpu.cstat[a] & 1) === 0) {
      this.cpu.cstat[a] |= 1;
    } else {
      this.cpu.cstat[a] &= 0xfe;
    }
    return { ok: true };
  }

  setReg(i: number, hex: string | bigint): OkResult {
    const v = typeof hex === 'string' ? BigInt(`0x${hex}`) : hex;
    if (i <= 0 || i > 31 || this.cpu.rreg[i].source !== fROM_REGISTER) {
      return { ok: false };
    }
    this.cpu.rreg[i].val = BigInt.asUintN(64, v);
    this.cpu.wreg[i].val = BigInt.asUintN(64, v);
    return { ok: true };
  }

  setFReg(i: number, f: number): OkResult {
    if (i < 0 || i > 31 || this.cpu.rreg[i + 32].source !== fROM_REGISTER) {
      return { ok: false };
    }
    const val = u64(f);
    this.cpu.rreg[i + 32].val = val;
    this.cpu.wreg[i + 32].val = val;
    return { ok: true };
  }

  setMem(addr: number, hex: string | bigint): OkResult {
    const a = addr & ~7;
    if (a + 8 > this.cpu.data.length) {
      return { ok: false };
    }
    const v = typeof hex === 'string' ? BigInt(`0x${hex}`) : hex;
    unpack(v, this.cpu.data, a);
    for (let i = 0; i < 8; i++) {
      this.cpu.dstat[a + i] = wRITTEN;
    }
    return { ok: true };
  }

  setMemDouble(addr: number, f: number): OkResult {
    return this.setMem(addr, u64(f));
  }

  mnem(addr: number): string {
    const idx = Math.floor(addr / 4);
    if (idx < this.mnemonic.length) {
      return this.mnemonic[idx];
    }
    return '';
  }

  program(): ProgramView {
    return getProgramView(this);
  }

  snapshot(): SnapshotView {
    return getSnapshotView(this);
  }
}
