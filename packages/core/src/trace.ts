// WebMIPS64 — generador de trazas compatible con el oráculo de QtMips64.
// SPDX-License-Identifier: AGPL-3.0-only
//
// El formato se documenta en tools/oracle/README.md.  Este archivo debe
// producir exactamente el mismo texto que webmips64-oracle para el mismo
// programa, configuración y entradas.

import type { Config, Message } from './api-types';
import { toHex32, toHex64 } from './int64';
import { Sim } from './sim';
import { HALTED, WAITING_FOR_INPUT } from './types';

export interface TraceOptions {
  maxCycles?: number;
  summary?: boolean;
}

const KIND = {
  dataHazard: 0,
  branchTakenStall: 1,
  branchMispredictedStall: 2,
  structuralStall: 3,
  noSuchCodeMemory: 4,
  integerOverflow: 5,
  divideByZero: 6,
  uninitializedMemory: 7,
  noSuchDataMemory: 8,
  misalignedMemory: 9,
  unpredictableDelaySlot: 10,
  unpredictableDivision: 11,
} as const;

const UNIT: Record<string, number> = {
  ID: 0,
  EX: 1,
  ADD: 2,
  'FP-ADD': 2,
  MUL: 3,
  'FP-MUL': 3,
  DIV: 4,
  'FP-DIV': 4,
  MEM: 5,
};

const STATUS = {
  raw: 1,
  waw: 2,
  war: 6,
} as const;

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) {
    out += byte.toString(16).padStart(2, '0');
  }
  return out;
}

function escapeC(bytes: Uint8Array): string {
  let out = '';
  for (const c of bytes) {
    switch (c) {
      case 10:
        out += '\\n';
        break;
      case 92:
        out += '\\\\';
        break;
      case 34:
        out += '\\"';
        break;
      case 9:
        out += '\\t';
        break;
      default:
        if (c < 0x20 || c >= 0x7f) {
          out += `\\x${c.toString(16).padStart(2, '0')}`;
        } else {
          out += String.fromCharCode(c);
        }
        break;
    }
  }
  return out;
}

function fnv32(bytes: Uint8Array): number {
  let hash = 0x811c9dc5 >>> 0;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function fnvBytes(bytes: Uint8Array): number {
  return fnv32(bytes);
}

function fnvWords(words: Uint32Array): number {
  let hash = 0x811c9dc5 >>> 0;
  for (const word of words) {
    for (let shift = 0; shift < 32; shift += 8) {
      hash ^= (word >>> shift) & 0xff;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return hash >>> 0;
}

function parseReg(label: string | undefined): number {
  if (!label) return -1;
  const int = /^R(\d+)$/.exec(label);
  if (int) return Number(int[1]);
  const fp = /^F(\d+)$/.exec(label);
  if (fp) return 32 + Number(fp[1]);
  return -1;
}

function writeEvent(out: string[], message: Message): void {
  const stage = message.stage ?? 'ID';
  const unit = UNIT[stage] ?? 0;
  switch (message.code) {
    case 'raw_stall':
      out.push(`E ${KIND.dataHazard} ${unit} ${STATUS.raw} ${parseReg(message.reg)}\n`);
      break;
    case 'waw_stall':
      out.push(`E ${KIND.dataHazard} ${unit} ${STATUS.waw} ${parseReg(message.reg)}\n`);
      break;
    case 'war_stall':
      out.push(`E ${KIND.dataHazard} ${unit} ${STATUS.war} ${parseReg(message.reg)}\n`);
      break;
    case 'branch_taken_stall':
      out.push(`E ${KIND.branchTakenStall} 0 0 -1\n`);
      break;
    case 'branch_mispredicted_stall':
      out.push(`E ${KIND.branchMispredictedStall} 0 0 -1\n`);
      break;
    case 'structural_stall':
      out.push(`E ${KIND.structuralStall} ${unit} 0 -1\n`);
      break;
    case 'no_such_code_memory':
      out.push(`E ${KIND.noSuchCodeMemory} 0 0 -1\n`);
      break;
    case 'integer_overflow':
      out.push(`E ${KIND.integerOverflow} 0 0 -1\n`);
      break;
    case 'divide_by_zero':
      out.push(`E ${KIND.divideByZero} 0 0 -1\n`);
      break;
    case 'uninitialized_memory':
      out.push(`E ${KIND.uninitializedMemory} 0 0 -1\n`);
      break;
    case 'no_such_data_memory':
      out.push(`E ${KIND.noSuchDataMemory} 0 0 -1\n`);
      break;
    case 'data_misaligned':
      out.push(`E ${KIND.misalignedMemory} 0 0 -1\n`);
      break;
    case 'unpredictable_delay_slot':
      out.push(`E ${KIND.unpredictableDelaySlot} 0 0 -1\n`);
      break;
    case 'unpredictable_division':
      out.push(`E ${KIND.unpredictableDivision} 4 0 -1\n`);
      break;
    default:
      break;
  }
}

function writeHeader(sim: Sim, cfg: Config, out: string[]): void {
  const cpu = sim.cpu;
  out.push('WEBMIPS64-TRACE 1\n');
  out.push(
    `CFG codebits=${cfg.codeBits} databits=${cfg.dataBits} add=${cfg.addLatency} ` +
      `mul=${cfg.mulLatency} div=${cfg.divLatency} forwarding=${cfg.forwarding ? 1 : 0} ` +
      `delayslot=${cfg.delaySlot ? 1 : 0} btb=${cfg.btb ? 1 : 0} ` +
      `registersasnumbers=${cfg.registersAsNumbers ? 1 : 0}\n`,
  );
  out.push(`CODE ${bytesToHex(cpu.code)}\n`);
  out.push(`CSTAT ${bytesToHex(cpu.cstat)}\n`);
  out.push(`DATA ${bytesToHex(cpu.data)}\n`);
  out.push(`DSTAT ${bytesToHex(cpu.dstat)}\n`);
  for (let i = 0; i < sim.codelines.length; i++) {
    out.push(`CL ${i} ${sim.codelines[i]}\n`);
  }
  for (let i = 0; i < sim.datalines.length; i++) {
    out.push(`DL ${i} ${sim.datalines[i]}\n`);
  }
}

function stage(active: boolean, ir: number): string {
  return `${active ? 1 : 0},${toHex32(ir)}`;
}

function stateOf(sim: Sim): number {
  if (sim.cpu.status === HALTED) return 1;
  if (sim.cpu.keyboard !== 0) return 2;
  return 0;
}

function stateName(state: number): string {
  return state === 1 ? 'HALTED' : state === 2 ? 'WAITING' : 'RUNNING';
}

function writeCycle(sim: Sim, out: string[], messages: Message[]): void {
  const cpu = sim.cpu;
  const pipe = sim.pipe;
  const state = stateOf(sim);

  out.push(
    `C ${sim.cycles} STATE ${state} CPU ${cpu.status} PC ${toHex32(cpu.PC)} ` +
      `FCC ${cpu.fp_cc ? 1 : 0}\n`,
  );

  let rLine = 'R';
  for (let i = 0; i < 64; i++) {
    rLine += ` ${toHex64(cpu.rreg[i].val)}:${cpu.rreg[i].source}`;
  }
  out.push(`${rLine}\n`);

  let wLine = 'W';
  for (let i = 0; i < 64; i++) {
    wLine += ` ${toHex64(cpu.wreg[i].val)}:${cpu.wreg[i].source}`;
  }
  out.push(`${wLine}\n`);

  let pLine =
    `P IF ${stage(pipe.active, cpu.PC)} ID ${stage(pipe.if_id.active, pipe.if_id.IR)} ` +
    `EX ${stage(pipe.integer.active, pipe.integer.IR)} A `;
  for (let i = 0; i < sim.ADD_LATENCY; i++) {
    if (i > 0) pLine += ';';
    pLine += stage(pipe.a[i].active, pipe.a[i].IR);
  }
  pLine += ' M ';
  for (let i = 0; i < sim.MUL_LATENCY; i++) {
    if (i > 0) pLine += ';';
    pLine += stage(pipe.m[i].active, pipe.m[i].IR);
  }
  pLine +=
    ` DIV ${stage(pipe.div.active, pipe.div.IR)} ` +
    `MEM ${stage(pipe.ex_mem.active, pipe.ex_mem.IR)} ` +
    `WB ${stage(pipe.mem_wb.active, pipe.mem_wb.IR)}\n`;
  out.push(pLine);

  out.push(
    `S ${sim.cycles} ${sim.instructions} ${sim.loads} ${sim.stores} ` +
      `${sim.rawStalls} ${sim.wawStalls} ${sim.warStalls} ${sim.structuralStalls} ` +
      `${sim.branchTakenStalls} ${sim.branchMispredictStalls}\n`,
  );

  for (const message of messages) writeEvent(out, message);

  out.push(`T ${escapeC(cpu.Terminal)}\n`);
  out.push(`MMH ${toHex32(fnvBytes(cpu.mm))}\n`);
  out.push(
    `MEMH ${toHex32(fnvBytes(cpu.code))} ${toHex32(fnvBytes(cpu.data))} ` +
      `${toHex32(fnvBytes(cpu.dstat))} ${toHex32(fnvWords(cpu.screen))}\n`,
  );
}

export function trace(sim: Sim, inputList: string[] = [], options: TraceOptions = {}): string {
  const out: string[] = [];
  const inputs = [...inputList];
  const maxCycles = options.maxCycles ?? 100000;
  const summary = options.summary ?? false;

  writeHeader(sim, sim.cfg, out);

  let lastMessages: Message[] = [];
  while (sim.cpu.status !== HALTED && sim.cycles < maxCycles) {
    const ret = sim.oneCycle();
    lastMessages = sim.lastMsgs;
    if (!summary) writeCycle(sim, out, lastMessages);

    if (ret === WAITING_FOR_INPUT) {
      const nextInput = inputs.shift();
      if (nextInput === undefined) {
        out.push('INPUT EOF\n');
        break;
      }
      sim.sendInput(nextInput);
    }
  }

  if (summary) writeCycle(sim, out, lastMessages);

  out.push(`END ${stateName(stateOf(sim))} ${sim.cycles} ${sim.instructions}\n`);
  return out.join('');
}

export function traceSource(
  source: string,
  cfg: Config,
  inputList: string[] = [],
  options: TraceOptions = {},
): string {
  const sim = new Sim(cfg);
  const errors = sim.load(source);
  if (errors.length > 0) {
    const out = ['WEBMIPS64-TRACE 1\n'];
    out.push(
      `CFG codebits=${cfg.codeBits} databits=${cfg.dataBits} add=${cfg.addLatency} ` +
        `mul=${cfg.mulLatency} div=${cfg.divLatency} forwarding=${cfg.forwarding ? 1 : 0} ` +
        `delayslot=${cfg.delaySlot ? 1 : 0} btb=${cfg.btb ? 1 : 0} ` +
        `registersasnumbers=${cfg.registersAsNumbers ? 1 : 0}\n`,
    );
    out.push('ASM ERR\n');
    for (const error of errors) {
      out.push(`ERR ${error.line} ${error.code} ${error.text}\n`);
    }
    out.push('END ASM_ERROR 0 0\n');
    return out.join('');
  }
  return trace(sim, inputList, options);
}
