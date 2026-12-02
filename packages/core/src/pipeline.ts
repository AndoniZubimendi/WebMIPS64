// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// 5-stage pipeline simulator with forwarding, hazard detection, and multi-cycle FP units.
// Ported from the original WinMIPS64 pipeline (pipeline.cpp, utils.cpp).

import { cvtLD, f64, MIN_INT64, MIN_INT64_U, u64 } from './int64';
import { pack32 } from './memory';
import {
  accBOTH,
  accREAD,
  accWRITE,
  BRANCH_MISPREDICTED_STALL,
  BRANCH_TAKEN_STALL,
  bRANCH_NOT_TAKEN,
  bRANCH_TAKEN,
  DATA_ERR,
  DATA_MISALIGNED,
  DIVIDE_BY_ZERO,
  EMPTY,
  f_ADD_D,
  f_C_EQ_D,
  f_C_LE_D,
  f_C_LT_D,
  f_CVT_D_L,
  f_CVT_L_D,
  f_DIV_D,
  f_MOV_D,
  f_MUL_D,
  f_SUB_D,
  fROM_ADD,
  fROM_DIV,
  fROM_EX,
  fROM_MEM,
  fROM_MUL,
  fROM_REGISTER,
  HALTED,
  type IdEXReg,
  INTEGER_OVERFLOW,
  i_ANDI,
  i_BEQ,
  i_BEQZ,
  i_BNE,
  i_BNEZ,
  i_DADDI,
  i_DADDIU,
  i_J,
  i_JAL,
  i_L_D,
  i_LB,
  i_LBU,
  i_LD,
  i_LH,
  i_LHU,
  i_LUI,
  i_LW,
  i_LWU,
  i_ORI,
  i_S_D,
  i_SB,
  i_SD,
  i_SH,
  i_SLTI,
  i_SLTIU,
  i_SPECIAL,
  i_SW,
  i_XORI,
  LOADS,
  mMIO,
  NO_SUCH_CODE_MEMORY,
  NO_SUCH_DATA_MEMORY,
  nOT_A_BRANCH,
  nOT_AVAILABLE,
  OK,
  type Pipeline,
  type Processor,
  RAW,
  type Result,
  r_AND,
  r_DADD,
  r_DADDU,
  r_DDIV,
  r_DDIVU,
  r_DMUL,
  r_DMULU,
  r_DSLL,
  r_DSLLV,
  r_DSRA,
  r_DSRAV,
  r_DSRL,
  r_DSRLV,
  r_DSUB,
  r_DSUBU,
  r_JALR,
  r_JR,
  r_MOVN,
  r_MOVZ,
  r_NOR,
  r_OR,
  r_SLT,
  r_SLTU,
  r_XOR,
  STALLED,
  STORES,
  tBC,
  tBRANCH,
  tFLOAD,
  tFSTORE,
  tHALT,
  tJREG,
  tJREGN,
  tJUMP,
  tLOAD,
  tNOP,
  tREG1I,
  tREG2C,
  tREG2F,
  tREG2I,
  tREG2S,
  tREG3,
  tREG3F,
  tREG3X,
  tREGDI,
  tREGID,
  tSTORE,
  UNPREDICTABLE_DELAY_SLOT,
  UNPREDICTABLE_DIVISION,
  vACANT,
  WAR,
  WAW,
  wRITTEN,
} from './types';
import { parseInstruction } from './utils';

export function available(cpu: Processor, r: number): boolean {
  if (r <= 0) {
    return true;
  }
  return cpu.rreg[r].source > nOT_AVAILABLE;
}

export function unavail(cpu: Processor, typ: number, r: number): void {
  if (r < 0) return;
  if (typ === accREAD || typ === accBOTH) {
    if (cpu.rreg[r].source > nOT_AVAILABLE) {
      cpu.rreg[r].source = nOT_AVAILABLE;
    } else {
      cpu.rreg[r].source--;
    }
  }
  if (typ === accWRITE || typ === accBOTH) {
    if (cpu.wreg[r].source > nOT_AVAILABLE) {
      cpu.wreg[r].source = nOT_AVAILABLE;
    } else {
      cpu.wreg[r].source--;
    }
  }
}

export function makeAvailable(cpu: Processor, r: number, lmd: bigint): void {
  if (cpu.rreg[r].source < nOT_AVAILABLE) {
    cpu.rreg[r].source++;
  } else {
    cpu.rreg[r].source = fROM_REGISTER;
    cpu.rreg[r].val = lmd;
  }
  if (cpu.wreg[r].source < nOT_AVAILABLE) {
    cpu.wreg[r].source++;
  } else {
    cpu.wreg[r].source = fROM_REGISTER;
    cpu.wreg[r].val = lmd;
  }
}

export function waw(pipe: Pipeline, typ: number, function_: number, r: number): boolean {
  switch (typ) {
    case tREGID:
    case tREGDI:
    case tLOAD:
    case tFLOAD:
    case tFSTORE:
    case tSTORE:
    case tREG2F:
    case tREG3:
    case tREG1I:
    case tREG2I:
    case tREG2S:
      if (pipe.div.active && pipe.div.cycles < pipe.DIV_LATENCY && pipe.div.ins.rd === r) {
        return true;
      }
      for (let i = 1; i < pipe.MUL_LATENCY; i++) {
        if (pipe.m[i].active && pipe.m[i].ins.rd === r) {
          return true;
        }
      }
      for (let i = 1; i < pipe.ADD_LATENCY; i++) {
        if (pipe.a[i].active && pipe.a[i].ins.rd === r) {
          return true;
        }
      }
      break;

    case tREG3F:
    case tREG3X:
      switch (function_) {
        case f_DIV_D:
        case r_DDIV:
        case r_DDIVU:
          break;
        case f_MUL_D:
        case r_DMUL:
        case r_DMULU:
          if (pipe.div.active && pipe.div.cycles < pipe.DIV_LATENCY && pipe.div.ins.rd === r) {
            return true;
          }
          for (let i = 1; i < pipe.ADD_LATENCY; i++) {
            if (pipe.a[i].active && pipe.a[i].ins.rd === r) {
              return true;
            }
          }
          break;
        case f_ADD_D:
        case f_SUB_D:
          if (pipe.div.active && pipe.div.cycles < pipe.DIV_LATENCY && pipe.div.ins.rd === r) {
            return true;
          }
          for (let i = 1; i < pipe.MUL_LATENCY; i++) {
            if (pipe.m[i].active && pipe.m[i].ins.rd === r) {
              return true;
            }
          }
          break;
      }
      break;
  }
  return false;
}

export function ifStage(pipe: Pipeline, cpu: Processor, delaySlot: boolean, btb: boolean): number {
  if (pipe.if_id.active) {
    return STALLED;
  }
  if (pipe.active) {
    pipe.if_id.IR = cpu.PC;
    const codeword = pack32(cpu.code, cpu.PC);
    parseInstruction(codeword, pipe.if_id.ins);
  } else {
    pipe.if_id.active = false;
    return OK;
  }

  // Instruction just fetched may need to be nullified
  pipe.if_id.active = true;
  pipe.if_id.in_delay_slot = delaySlot && pipe.next_is_delay_slot;
  pipe.next_is_delay_slot = false;
  if (!delaySlot && pipe.branch) {
    pipe.if_id.active = false;
    pipe.if_id.ins.typ = tNOP;
  }
  if (pipe.if_id.ins.typ === tHALT) {
    pipe.active = false;
  }

  pipe.if_id.NPC = (cpu.PC + 4) >>> 0;
  pipe.if_id.predicted = false;

  if (!pipe.branch && btb && (cpu.cstat[cpu.PC] & 2) !== 0) {
    pipe.if_id.NPC = (cpu.PC + 4 + 4 * pipe.if_id.ins.Imm) >>> 0;
    pipe.if_id.predicted = true;
  } else if (pipe.branch && pipe.active) {
    pipe.if_id.NPC = pipe.destination;
  }

  let status = OK;
  if (pipe.if_id.NPC >= cpu.codesize) {
    status = NO_SUCH_CODE_MEMORY;
    pipe.active = false;
  } else {
    cpu.PC = pipe.if_id.NPC;
  }
  pipe.branch = false;
  return status;
}

export function alreadyTarget(pipe: Pipeline, r: number): boolean {
  if (pipe.div.active && pipe.div.cycles === pipe.DIV_LATENCY && pipe.div.ins.rd === r) {
    return true;
  }
  if (pipe.m[0].active && pipe.m[0].ins.rd === r) {
    return true;
  }
  if (pipe.a[0].active && pipe.a[0].ins.rd === r) {
    return true;
  }
  if (pipe.integer.active && pipe.integer.ins.target === r) {
    return true;
  }
  return false;
}

export function alreadyWaitedFor(pipe: Pipeline, r: number): boolean {
  if (pipe.m[0].active) {
    if (pipe.m[0].ins.rs === r || pipe.m[0].ins.rt === r) {
      return true;
    }
  }
  if (pipe.a[0].active) {
    if (pipe.a[0].ins.rs === r || pipe.a[0].ins.rt === r) {
      return true;
    }
  }
  if (pipe.div.active && pipe.div.cycles === pipe.DIV_LATENCY) {
    if (pipe.div.ins.rs === r || pipe.div.ins.rt === r) {
      return true;
    }
  }
  if (pipe.integer.active) {
    if (pipe.integer.ins.src1 === r || pipe.integer.ins.src2 === r) {
      return true;
    }
  }
  return false;
}

export function isControlTransfer(typ: number): boolean {
  return typ === tBRANCH || typ === tBC || typ === tJUMP || typ === tJREG || typ === tJREGN;
}

export function idStage(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  btb: boolean,
  delaySlot: boolean,
  rawreg: { val: number },
): number {
  let A = 0n;
  let B = 0n;

  if (!pipe.if_id.active) {
    return EMPTY;
  }
  const ins = pipe.if_id.ins;
  const typ = ins.typ;

  // MIPS64 declara UNPREDICTABLE una transferencia de control dentro del
  // delay slot de otra.  QtMips64 la detiene en ID antes de ejecutarla.
  if (delaySlot && pipe.if_id.in_delay_slot && isControlTransfer(typ)) {
    pipe.if_id.active = false;
    pipe.active = false;
    return UNPREDICTABLE_DELAY_SLOT;
  }

  if (pipe.integer.active) {
    if (typ !== tREG3F && typ !== tREG3X) {
      return STALLED; // exit is blocked
    }
  }

  switch (typ) {
    case tLOAD:
    case tFLOAD:
    case tREG2I:
    case tREG2S:
    case tREG2F:
      if (!forwarding) {
        if (!available(cpu, ins.rs)) {
          rawreg.val = ins.rs;
          return RAW;
        }
      }
      pipe.integer.rA = ins.rs;
      pipe.integer.rB = -1;
      break;

    case tREGID:
      if (!forwarding) {
        if (!available(cpu, ins.rt)) {
          rawreg.val = ins.rt;
          return RAW;
        }
      }
      pipe.integer.rA = ins.rt;
      pipe.integer.rB = -1;
      break;

    case tREGDI:
      if (!forwarding) {
        if (!available(cpu, ins.rd)) {
          rawreg.val = ins.rd;
          return RAW;
        }
      }
      pipe.integer.rA = ins.rd;
      pipe.integer.rB = -1;
      break;

    case tSTORE:
    case tREG3:
    case tFSTORE:
    case tREG2C:
      if (!forwarding) {
        if (!available(cpu, ins.rt)) {
          rawreg.val = ins.rt;
          return RAW;
        }
        if (!available(cpu, ins.rs)) {
          rawreg.val = ins.rs;
          return RAW;
        }
      }
      pipe.integer.rA = ins.rs;
      pipe.integer.rB = ins.rt;
      break;

    case tREG3F:
    case tREG3X:
      if (!forwarding) {
        if (!available(cpu, ins.rt)) {
          rawreg.val = ins.rt;
          return RAW;
        }
        if (!available(cpu, ins.rs)) {
          rawreg.val = ins.rs;
          return RAW;
        }
      }
      break;

    case tJREG:
    case tJREGN:
      if (!available(cpu, ins.rt)) {
        rawreg.val = ins.rt;
        return RAW;
      }
      B = cpu.rreg[ins.rt].val;
      break;

    case tBRANCH:
      if (!available(cpu, ins.rs)) {
        rawreg.val = ins.rs;
        return RAW;
      }
      if (!available(cpu, ins.rt)) {
        rawreg.val = ins.rt;
        return RAW;
      }
      A = cpu.rreg[ins.rs].val;
      B = cpu.rreg[ins.rt].val;
      break;
  }

  let branchStatus = nOT_A_BRANCH;
  let predictable = false;

  const chk = (r: number): boolean => {
    if (alreadyTarget(pipe, r)) {
      rawreg.val = r;
      return true;
    }
    return false;
  };

  const chkW = (r: number): boolean => {
    if (alreadyWaitedFor(pipe, r)) {
      rawreg.val = r;
      return true;
    }
    return false;
  };

  const dest = (): number => (pipe.if_id.NPC + 4 * pipe.if_id.ins.Imm) >>> 0;

  switch (typ) {
    case tREG2F:
    case tREG2S:
      if (chk(ins.rs)) return RAW;
      if (chk(ins.rd)) return WAW;
      if (chkW(ins.rd)) return WAR;
      break;

    case tREG2C:
    case tSTORE:
    case tFSTORE:
      if (chk(ins.rs)) return RAW;
      if (chk(ins.rt)) return RAW;
      break;

    case tREG2I:
    case tLOAD:
    case tFLOAD:
      if (chk(ins.rs)) return RAW;
      if (chk(ins.rt)) return RAW;
      if (chkW(ins.rt)) return WAR;
      break;

    case tREG1I:
      if (chk(ins.rt)) return RAW;
      if (chkW(ins.rt)) return WAR;
      break;

    case tREG3:
      if (chk(ins.rs)) return RAW;
      if (chk(ins.rt)) return RAW;
      if (chk(ins.rd)) return WAW;
      if (chkW(ins.rd)) return WAR;
      break;

    case tREGDI:
    case tREGID:
      if (chk(ins.rt)) return RAW;
      if (chk(ins.rd)) return WAW;
      if (chkW(ins.rd)) return WAR;
      break;

    case tREG3F:
    case tREG3X: {
      let unit: IdEXReg | null = null;
      switch (ins.function) {
        case f_ADD_D:
        case f_SUB_D:
          if (pipe.a[0].active) return STALLED;
          unit = pipe.a[0];
          break;
        case f_MUL_D:
        case r_DMUL:
        case r_DMULU:
          if (pipe.m[0].active) return STALLED;
          unit = pipe.m[0];
          break;
        case f_DIV_D:
        case r_DDIV:
        case r_DDIVU:
          if (pipe.div.active) return STALLED;
          unit = pipe.div;
          break;
      }
      if (unit !== null) {
        if (chk(ins.rs)) return RAW;
        if (chk(ins.rt)) return RAW;
        if (chk(ins.rd)) return WAW;
        if (chkW(ins.rd)) return WAR;
        unit.rA = ins.rs;
        unit.rB = ins.rt;
        unit.active = true;
        unit.NPC = pipe.if_id.NPC;
        unit.IR = pipe.if_id.IR;
        unit.ins = { ...ins };
        if (unit === pipe.div) {
          pipe.div.cycles = pipe.DIV_LATENCY;
        }
      }
      pipe.if_id.active = false;
      return OK;
    }

    case tBRANCH:
      if (chk(ins.rs)) return RAW;
      if (chk(ins.rt)) return RAW;
      branchStatus = bRANCH_NOT_TAKEN;
      predictable = true;
      if (ins.opcode === i_BEQ && A === B) {
        branchStatus = bRANCH_TAKEN;
        pipe.branch = true;
        pipe.destination = dest();
      }
      if (ins.opcode === i_BNE && A !== B) {
        branchStatus = bRANCH_TAKEN;
        pipe.branch = true;
        pipe.destination = dest();
      }
      pipe.if_id.active = false;
      break;

    case tBC:
      branchStatus = bRANCH_NOT_TAKEN;
      predictable = true;
      if (ins.tf !== 0 && cpu.fp_cc) {
        branchStatus = bRANCH_TAKEN;
        pipe.branch = true;
        pipe.destination = dest();
      }
      if (ins.tf === 0 && !cpu.fp_cc) {
        branchStatus = bRANCH_TAKEN;
        pipe.branch = true;
        pipe.destination = dest();
      }
      pipe.if_id.active = false;
      break;

    case tJREGN:
      if (chk(ins.rt)) return RAW;
      branchStatus = bRANCH_NOT_TAKEN;
      predictable = true;
      if (B === 0n && ins.opcode === i_BEQZ) {
        branchStatus = bRANCH_TAKEN;
        pipe.branch = true;
        pipe.destination = dest();
      }
      if (B !== 0n && ins.opcode === i_BNEZ) {
        branchStatus = bRANCH_TAKEN;
        pipe.branch = true;
        pipe.destination = dest();
      }
      pipe.if_id.active = false;
      break;

    case tJUMP:
      predictable = true;
      branchStatus = bRANCH_TAKEN;
      if (ins.opcode === i_J) {
        pipe.branch = true;
        pipe.destination = dest();
        pipe.if_id.active = false;
      }
      if (ins.opcode === i_JAL) {
        pipe.branch = true;
        pipe.destination = dest();
      }
      break;

    case tJREG:
      if (chk(ins.rt)) return RAW;
      branchStatus = bRANCH_TAKEN;
      if (ins.opcode === i_SPECIAL && ins.function === r_JR) {
        pipe.branch = true;
        pipe.destination = Number(B) >>> 0;
        pipe.if_id.active = false;
      }
      if (ins.opcode === i_SPECIAL && ins.function === r_JALR) {
        pipe.branch = true;
        pipe.destination = Number(B) >>> 0;
      }
      break;
  }

  let status = OK;
  if (btb && predictable && !pipe.if_id.active) {
    if (branchStatus === bRANCH_TAKEN) {
      status = BRANCH_TAKEN_STALL;
      if ((cpu.cstat[pipe.if_id.IR] & 2) === 0) {
        // throw in an extra stall...
        cpu.cstat[pipe.if_id.IR] |= 2;
        pipe.if_id.active = true;
        return status;
      }
      if (pipe.if_id.predicted) {
        pipe.branch = false;
        status = OK;
      }
    }
    if (branchStatus === bRANCH_NOT_TAKEN) {
      if (pipe.if_id.predicted) {
        // it was predicted, but didn't happen!
        status = BRANCH_MISPREDICTED_STALL;
        if ((cpu.cstat[pipe.if_id.IR] & 2) !== 0) {
          cpu.cstat[pipe.if_id.IR] &= 0xfd;
          pipe.if_id.active = true;
          return status;
        }
        // tell IF to re-fetch from here + 4
        pipe.branch = true;
        pipe.destination = (pipe.if_id.IR + 4) >>> 0;
      }
    }
  } else if (branchStatus === bRANCH_TAKEN) {
    status = BRANCH_TAKEN_STALL;
  }

  if (delaySlot && isControlTransfer(typ)) {
    pipe.next_is_delay_slot = true;
  }

  pipe.integer.NPC = pipe.if_id.NPC;
  pipe.integer.IR = pipe.if_id.IR;
  pipe.integer.ins = { ...ins };
  pipe.integer.Imm = ins.Imm;
  pipe.integer.active = true;
  pipe.if_id.active = false;
  return status;
}

export function exDiv(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  rawreg: { val: number },
): number {
  let status = EMPTY;
  let fpR = 0n;

  const ins = pipe.div.ins;
  const rA = pipe.div.rA;
  const rB = pipe.div.rB;
  if (pipe.div.active) {
    if (pipe.div.cycles === pipe.DIV_LATENCY) {
      // Trying to start a new one...
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (!available(cpu, rB)) {
        rawreg.val = rB;
        return RAW;
      }
      if (waw(pipe, ins.typ, ins.function, ins.rd)) {
        rawreg.val = ins.rd;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rd);
      const a = cpu.rreg[rA].val;
      const b = cpu.rreg[rB].val;
      status = OK;
      switch (ins.function) {
        case f_DIV_D: {
          const fa = f64(a);
          const fb = f64(b);
          // La división FP por cero sigue IEEE: el resultado es ±inf/NaN.
          // QtMips64 lo informa como evento, pero no detiene la ejecución.
          fpR = u64(fa / fb);
          if (fb === 0.0) status = DIVIDE_BY_ZERO;
          break;
        }
        case r_DDIV: {
          const sa = BigInt.asIntN(64, a);
          const sb = BigInt.asIntN(64, b);
          if (sb !== 0n) {
            if (sa === MIN_INT64 && sb === -1n) {
              fpR = MIN_INT64_U;
            } else {
              fpR = BigInt.asUintN(64, sa / sb);
            }
          } else {
            status = UNPREDICTABLE_DIVISION;
          }
          break;
        }
        case r_DDIVU:
          if (b !== 0n) {
            fpR = BigInt.asUintN(64, a / b);
          } else {
            status = UNPREDICTABLE_DIVISION;
          }
          break;
      }
      if (status === UNPREDICTABLE_DIVISION) {
        pipe.div.active = false;
        return status;
      }
      pipe.div.ALUOutput = fpR;
      pipe.div.cycles--;
    } else if (pipe.div.cycles > 0) {
      pipe.div.cycles--;
      status = OK;
    }

    if (pipe.div.cycles === 0) {
      if (!pipe.ex_mem.active) {
        // finish divide
        pipe.ex_mem.ins = { ...ins };
        pipe.ex_mem.IR = pipe.div.IR;
        pipe.ex_mem.ALUOutput = pipe.div.ALUOutput;
        if (forwarding) {
          cpu.wreg[ins.rd].val = pipe.div.ALUOutput;
          cpu.wreg[ins.rd].source = fROM_DIV;
        }
        pipe.ex_mem.active = true;
        pipe.ex_mem.NPC = pipe.div.NPC;
        pipe.ex_mem.rB = pipe.div.rB;
        pipe.div.active = false;
        return status;
      }
      return STALLED;
    }
  }
  return status;
}

export function exFP(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  rawreg: { val: number },
  status: number[],
  mul: boolean,
): void {
  const u = mul ? pipe.m : pipe.a;
  const n = mul ? pipe.MUL_LATENCY : pipe.ADD_LATENCY;
  const src = mul ? fROM_MUL : fROM_ADD;

  for (let i = 0; i < n; i++) {
    status[i] = OK;
  }
  let ins = u[n - 1].ins;
  if (u[n - 1].active) {
    if (!pipe.ex_mem.active) {
      pipe.ex_mem.ins = { ...ins };
      pipe.ex_mem.IR = u[n - 1].IR;
      pipe.ex_mem.ALUOutput = u[n - 1].ALUOutput;
      if (forwarding) {
        cpu.wreg[ins.rd].val = u[n - 1].ALUOutput;
        cpu.wreg[ins.rd].source = src;
      }
      u[n - 1].active = false;
      pipe.ex_mem.active = true;
      pipe.ex_mem.NPC = u[n - 1].NPC;
      pipe.ex_mem.rB = u[n - 1].rB;
    } else {
      status[n - 1] = STALLED;
    }
  } else {
    status[n - 1] = EMPTY;
  }

  for (let i = n - 1; i > 1; i--) {
    if (!u[i].active) {
      u[i] = { ...u[i - 1], ins: { ...u[i - 1].ins } };
      u[i - 1].active = false;
    } else if (u[i - 1].active) {
      status[i - 1] = STALLED;
    }
  }

  if (!u[1].active) {
    if (u[0].active) {
      // Trying to start a new one...
      const rA = u[0].rA;
      const rB = u[0].rB;
      ins = u[0].ins;
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        status[0] = RAW;
        return;
      }
      if (!available(cpu, rB)) {
        rawreg.val = rB;
        status[0] = RAW;
        return;
      }
      if (waw(pipe, ins.typ, ins.function, ins.rd)) {
        rawreg.val = ins.rd;
        status[0] = WAW;
        return;
      }
      unavail(cpu, accBOTH, ins.rd);
      const a = cpu.rreg[rA].val;
      const b = cpu.rreg[rB].val;
      let fpR = 0n;
      if (mul) {
        switch (ins.function) {
          case f_MUL_D:
            fpR = u64(f64(a) * f64(b));
            break;
          case r_DMUL:
            fpR = BigInt.asUintN(64, BigInt.asIntN(64, a) * BigInt.asIntN(64, b));
            break;
          case r_DMULU:
            fpR = BigInt.asUintN(64, a * b);
            break;
        }
      } else {
        switch (ins.function) {
          case f_ADD_D:
            fpR = u64(f64(a) + f64(b));
            break;
          case f_SUB_D:
            fpR = u64(f64(a) - f64(b));
            break;
        }
      }
      u[0].ALUOutput = fpR;
    }
    u[1] = { ...u[0], ins: { ...u[0].ins } };
    // idle latch copy
    u[0].active = false;
    u[0].IR = 0;
    u[0].NPC = 0;
    u[0].ALUOutput = 0n;
    u[0].Imm = 0;
    u[0].cycles = 0;
    u[0].rA = 0;
    u[0].rB = 0;
  } else if (u[0].active) {
    status[0] = STALLED;
  }
}

export function exMul(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  rawreg: { val: number },
  status: number[],
): void {
  exFP(pipe, cpu, forwarding, rawreg, status, true);
}

export function exAdd(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  rawreg: { val: number },
  status: number[],
): void {
  exFP(pipe, cpu, forwarding, rawreg, status, false);
}

export function sext(imm: number): bigint {
  return BigInt.asUintN(64, BigInt(imm << 0));
}

export function exInt(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  delaySlot: boolean,
  rawreg: { val: number },
): number {
  let condition = true;
  let status = OK;

  if (pipe.integer.active) {
    if (pipe.ex_mem.active) {
      return STALLED;
    }
  } else {
    return EMPTY;
  }

  const ins = pipe.integer.ins;
  const typ = ins.typ;
  const function_ = ins.function;
  const opcode = ins.opcode;
  const rA = pipe.integer.rA;
  const rB = pipe.integer.rB;
  const em = pipe.ex_mem;

  const fwd = (r: number): void => {
    if (forwarding && r !== 0) {
      cpu.wreg[r].val = em.ALUOutput;
      cpu.wreg[r].source = fROM_EX;
    }
  };

  const rv = (r: number): bigint => {
    if (r < 0) return 0n;
    return cpu.rreg[r].val;
  };

  switch (typ) {
    case tFLOAD:
      if (waw(pipe, typ, function_, ins.rt)) {
        rawreg.val = ins.rt;
        return WAW;
      }
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      unavail(cpu, accREAD, ins.rt);
      em.ALUOutput = BigInt.asUintN(64, rv(rA) + sext(ins.Imm));
      break;

    case tLOAD:
      if (waw(pipe, typ, function_, ins.rt)) {
        rawreg.val = ins.rt;
        return WAW;
      }
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      unavail(cpu, accREAD, ins.rt);
      em.ALUOutput = BigInt.asUintN(64, rv(rA) + sext(ins.Imm));
      break;

    case tFSTORE:
    case tSTORE:
      if (waw(pipe, typ, function_, ins.rt)) {
        rawreg.val = ins.rt;
        return RAW;
      }
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      em.ALUOutput = BigInt.asUintN(64, rv(rA) + sext(ins.Imm));
      break;

    case tREG1I:
      if (waw(pipe, typ, function_, ins.rt)) {
        rawreg.val = ins.rt;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rt);
      if (opcode === i_LUI) {
        em.ALUOutput = BigInt.asUintN(64, BigInt(ins.Imm) << 16n);
      }
      if (!isFatalStatus(status)) fwd(ins.rt);
      break;

    case tREG2I: {
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (waw(pipe, typ, function_, ins.rt)) {
        rawreg.val = ins.rt;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rt);
      const a = rv(rA);
      switch (opcode) {
        case i_DADDI: {
          const imm = BigInt.asUintN(64, BigInt(ins.Imm));
          const sum = BigInt.asUintN(64, a + imm);
          em.ALUOutput = sum;
          const signA = a >> 63n;
          const signImm = imm >> 63n;
          const signResult = sum >> 63n;
          if (signA === signImm && signResult !== signA) {
            status = INTEGER_OVERFLOW;
          }
          break;
        }
        case i_DADDIU:
          em.ALUOutput = BigInt.asUintN(64, a + sext(ins.Imm));
          break;
        case i_ANDI:
          em.ALUOutput = a & BigInt(ins.Imm & 0xffff);
          break;
        case i_ORI:
          em.ALUOutput = a | BigInt(ins.Imm & 0xffff);
          break;
        case i_XORI:
          em.ALUOutput = a ^ BigInt(ins.Imm & 0xffff);
          break;
        case i_SLTI:
          em.ALUOutput = BigInt.asIntN(64, a) < BigInt(ins.Imm) ? 1n : 0n;
          break;
        case i_SLTIU:
          em.ALUOutput = a < sext(ins.Imm) ? 1n : 0n;
          break;
      }
      if (!isFatalStatus(status)) fwd(ins.rt);
      break;
    }

    case tREG2S: {
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (waw(pipe, typ, function_, ins.rd)) {
        rawreg.val = ins.rd;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rd);
      const a = rv(rA);
      const sh = BigInt(ins.Imm & 0x3f);
      switch (function_) {
        case r_DSLL:
          em.ALUOutput = BigInt.asUintN(64, a << sh);
          break;
        case r_DSRL:
          em.ALUOutput = a >> sh;
          break;
        case r_DSRA:
          em.ALUOutput = BigInt.asUintN(64, BigInt.asIntN(64, a) >> sh);
          break;
      }
      if (!isFatalStatus(status)) fwd(ins.rd);
      break;
    }

    case tJUMP:
    case tJREG:
      if (ins.opcode === i_JAL || (ins.opcode === i_SPECIAL && ins.function === r_JALR)) {
        // Con delay slot el retorno apunta a la instrucción posterior al
        // slot (PC+8); sin delay slot, a la siguiente (PC+4).
        pipe.integer.NPC = (pipe.integer.IR + (delaySlot ? 8 : 4)) >>> 0;
        unavail(cpu, accBOTH, 31);
        if (forwarding) {
          cpu.wreg[31].val = BigInt(pipe.integer.NPC);
          cpu.wreg[31].source = fROM_EX;
        }
      }
      break;

    case tHALT:
      break;

    case tREG3: {
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (!available(cpu, rB)) {
        rawreg.val = rB;
        return RAW;
      }
      if (waw(pipe, typ, function_, ins.rd)) {
        rawreg.val = ins.rd;
        return WAW;
      }
      const a = rv(rA);
      const b = rv(rB);
      switch (function_) {
        case r_AND:
          em.ALUOutput = a & b;
          break;
        case r_OR:
          em.ALUOutput = a | b;
          break;
        case r_NOR:
          em.ALUOutput = BigInt.asUintN(64, ~(a | b));
          break;
        case r_XOR:
          em.ALUOutput = a ^ b;
          break;
        case r_SLT:
          em.ALUOutput = BigInt.asIntN(64, a) < BigInt.asIntN(64, b) ? 1n : 0n;
          break;
        case r_SLTU:
          em.ALUOutput = a < b ? 1n : 0n;
          break;
        case r_DADD: {
          const sum = BigInt.asUintN(64, a + b);
          em.ALUOutput = sum;
          const signA = a >> 63n;
          const signB = b >> 63n;
          const signResult = sum >> 63n;
          if (signA === signB && signResult !== signA) {
            status = INTEGER_OVERFLOW;
          }
          break;
        }
        case r_DADDU:
          em.ALUOutput = BigInt.asUintN(64, a + b);
          break;
        case r_DSUB: {
          const diff = BigInt.asUintN(64, a - b);
          em.ALUOutput = diff;
          const signA = a >> 63n;
          const signB = b >> 63n;
          const signResult = diff >> 63n;
          if (signA !== signB && signResult !== signA) {
            status = INTEGER_OVERFLOW;
          }
          break;
        }
        case r_DSUBU:
          em.ALUOutput = BigInt.asUintN(64, a - b);
          break;
        case r_DSLLV:
          em.ALUOutput = BigInt.asUintN(64, a << (b & 0x3fn));
          break;
        case r_DSRLV:
          em.ALUOutput = a >> (b & 0x3fn);
          break;
        case r_DSRAV:
          em.ALUOutput = BigInt.asUintN(64, BigInt.asIntN(64, a) >> (b & 0x3fn));
          break;
        case r_MOVZ:
          if (b === 0n) {
            em.ALUOutput = a;
          } else {
            condition = false;
          }
          break;
        case r_MOVN:
          if (b !== 0n) {
            em.ALUOutput = a;
          } else {
            condition = false;
          }
          break;
      }
      if (condition) {
        unavail(cpu, accBOTH, ins.rd);
      }
      if (condition) {
        if (!isFatalStatus(status)) fwd(ins.rd);
      }
      break;
    }

    case tREGID:
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (waw(pipe, typ, function_, ins.rd)) {
        rawreg.val = ins.rd;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rd);
      em.ALUOutput = rv(rA);
      if (!isFatalStatus(status)) fwd(ins.rd);
      break;

    case tREGDI:
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (waw(pipe, typ, function_, ins.rt)) {
        rawreg.val = ins.rt;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rt);
      em.ALUOutput = rv(rA);
      if (!isFatalStatus(status)) fwd(ins.rt);
      break;

    case tJREGN:
      break;

    case tREG2C: {
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (!available(cpu, rB)) {
        rawreg.val = rB;
        return RAW;
      }
      const a = f64(rv(rA));
      const b = f64(rv(rB));
      cpu.fp_cc = false;
      switch (function_) {
        case f_C_LT_D:
          if (a < b) cpu.fp_cc = true;
          break;
        case f_C_LE_D:
          if (a <= b) cpu.fp_cc = true;
          break;
        case f_C_EQ_D:
          if (a === b) cpu.fp_cc = true;
          break;
      }
      break;
    }

    case tREG2F: {
      if (!available(cpu, rA)) {
        rawreg.val = rA;
        return RAW;
      }
      if (waw(pipe, typ, function_, ins.rd)) {
        rawreg.val = ins.rd;
        return WAW;
      }
      unavail(cpu, accBOTH, ins.rd);
      const a = rv(rA);
      switch (function_) {
        case f_CVT_D_L:
          em.ALUOutput = u64(Number(BigInt.asIntN(64, a)));
          break;
        case f_CVT_L_D:
          em.ALUOutput = BigInt.asUintN(64, cvtLD(f64(a)));
          break;
        case f_MOV_D:
          em.ALUOutput = a;
          break;
      }
      if (!isFatalStatus(status)) fwd(ins.rd);
      break;
    }
  }

  if (isFatalStatus(status)) {
    pipe.integer.active = false;
    return status;
  }

  em.IR = pipe.integer.IR;
  em.ins = { ...ins };
  em.NPC = pipe.integer.NPC;
  em.rB = pipe.integer.rB;
  em.active = true;
  em.condition = condition;
  pipe.integer.active = false;
  return status;
}

export function memStage(
  pipe: Pipeline,
  cpu: Processor,
  forwarding: boolean,
  rawreg: { val: number },
): number {
  pipe.mem_wb.active = false;
  if (!pipe.ex_mem.active) {
    return EMPTY;
  }
  const condition = pipe.ex_mem.condition;
  const ins = pipe.ex_mem.ins;
  pipe.mem_wb.ins = { ...ins };

  const typ = ins.typ;
  let status = OK;
  const opcode = ins.opcode;
  const function_ = ins.function;
  const ptr = Number(pipe.ex_mem.ALUOutput & 0xffffffffn) >>> 0;
  const mw = pipe.mem_wb;

  const outside = ptr >= cpu.datasize && (ptr < mMIO || ptr >= mMIO + 16);
  const mmio = ptr >= mMIO && ptr < mMIO + 16;

  const readDataByte = (offset: number): number => {
    if (mmio) {
      return cpu.mm[offset - mMIO];
    }
    return cpu.data[offset];
  };

  const checkInit = (n: number): void => {
    if (mmio) return;
    for (let i = 0; i < n; i++) {
      if (cpu.dstat[ptr + i] === vACANT) {
        status = DATA_ERR;
      }
    }
  };

  switch (typ) {
    case tLOAD:
    case tFLOAD:
      status = LOADS;
      unavail(cpu, accBOTH, ins.rt);
      if (outside) {
        mw.LMD = 0n;
        status = NO_SUCH_DATA_MEMORY;
      } else {
        switch (opcode) {
          case i_LB:
            checkInit(1);
            mw.LMD = BigInt.asUintN(64, BigInt((readDataByte(ptr) << 24) >> 24));
            break;
          case i_LBU:
            checkInit(1);
            mw.LMD = BigInt(readDataByte(ptr));
            break;
          case i_LH: {
            if (ptr % 2 !== 0) {
              status = DATA_MISALIGNED;
              mw.LMD = 0n;
              break;
            }
            checkInit(2);
            const b0 = readDataByte(ptr);
            const b1 = readDataByte(ptr + 1);
            const val16 = ((b0 | (b1 << 8)) << 16) >> 16;
            mw.LMD = BigInt.asUintN(64, BigInt(val16));
            break;
          }
          case i_LHU: {
            if (ptr % 2 !== 0) {
              status = DATA_MISALIGNED;
              mw.LMD = 0n;
              break;
            }
            checkInit(2);
            const b0 = readDataByte(ptr);
            const b1 = readDataByte(ptr + 1);
            mw.LMD = BigInt(b0 | (b1 << 8));
            break;
          }
          case i_LW: {
            if (ptr % 4 !== 0) {
              status = DATA_MISALIGNED;
              mw.LMD = 0n;
              break;
            }
            checkInit(4);
            const val32 = pack32(mmio ? cpu.mm : cpu.data, mmio ? ptr - mMIO : ptr);
            mw.LMD = BigInt.asUintN(64, BigInt(val32 << 0));
            break;
          }
          case i_LWU: {
            if (ptr % 4 !== 0) {
              status = DATA_MISALIGNED;
              mw.LMD = 0n;
              break;
            }
            checkInit(4);
            const val32 = pack32(mmio ? cpu.mm : cpu.data, mmio ? ptr - mMIO : ptr);
            mw.LMD = BigInt(val32);
            break;
          }
          case i_LD:
          case i_L_D: {
            if (ptr % 8 !== 0) {
              status = DATA_MISALIGNED;
              mw.LMD = 0n;
              break;
            }
            checkInit(8);
            const lo = BigInt(pack32(mmio ? cpu.mm : cpu.data, mmio ? ptr - mMIO : ptr));
            const hi = BigInt(pack32(mmio ? cpu.mm : cpu.data, (mmio ? ptr - mMIO : ptr) + 4));
            mw.LMD = (hi << 32n) | lo;
            break;
          }
        }
      }
      if (!isFatalStatus(status) && forwarding && ins.rt !== 0) {
        cpu.wreg[ins.rt].val = mw.LMD;
        cpu.wreg[ins.rt].source = fROM_MEM;
      }
      break;

    case tSTORE:
    case tFSTORE: {
      const rB = pipe.ex_mem.rB;
      if (!available(cpu, rB)) {
        rawreg.val = rB;
        return RAW;
      }
      status = STORES;
      let v = 0n;
      if (rB >= 0) {
        v = cpu.rreg[rB].val;
      }
      const mark = (n: number): void => {
        if (!mmio) {
          for (let i = 0; i < n; i++) {
            cpu.dstat[ptr + i] = wRITTEN;
          }
        }
      };
      if (outside) {
        status = NO_SUCH_DATA_MEMORY;
      } else {
        const memBuf = mmio ? cpu.mm : cpu.data;
        const memOff = mmio ? ptr - mMIO : ptr;
        switch (opcode) {
          case i_SB:
            mark(1);
            memBuf[memOff] = Number(v & 0xffn);
            break;
          case i_SH:
            if (ptr % 2 !== 0) {
              status = DATA_MISALIGNED;
              break;
            }
            mark(2);
            memBuf[memOff] = Number(v & 0xffn);
            memBuf[memOff + 1] = Number((v >> 8n) & 0xffn);
            break;
          case i_SW:
            if (ptr % 4 !== 0) {
              status = DATA_MISALIGNED;
              break;
            }
            mark(4);
            memBuf[memOff] = Number(v & 0xffn);
            memBuf[memOff + 1] = Number((v >> 8n) & 0xffn);
            memBuf[memOff + 2] = Number((v >> 16n) & 0xffn);
            memBuf[memOff + 3] = Number((v >> 24n) & 0xffn);
            break;
          case i_SD:
          case i_S_D:
            if (ptr % 8 !== 0) {
              status = DATA_MISALIGNED;
              break;
            }
            mark(8);
            for (let i = 0; i < 8; i++) {
              memBuf[memOff + i] = Number((v >> BigInt(i * 8)) & 0xffn);
            }
            break;
        }
      }
      break;
    }

    case tREG3:
    case tREG3X:
    case tREG3F:
    case tREG2S:
      if (condition && forwarding && ins.rd !== 0) {
        cpu.wreg[ins.rd].source = fROM_MEM;
      }
      break;

    case tREG1I:
    case tREG2I:
    case tREGDI:
      if (forwarding && ins.rt !== 0) {
        cpu.wreg[ins.rt].source = fROM_MEM;
      }
      break;

    case tREGID:
    case tREG2F:
      if (forwarding && ins.rd !== 0) {
        cpu.wreg[ins.rd].source = fROM_MEM;
      }
      break;

    case tJUMP:
    case tJREG:
      if (forwarding && (opcode === i_JAL || (opcode === i_SPECIAL && function_ === r_JALR))) {
        cpu.wreg[31].source = fROM_MEM;
      }
      break;
  }

  pipe.ex_mem.active = false;
  if (isFatalStatus(status)) {
    mw.active = false;
    return status;
  }
  mw.active = true;
  mw.ALUOutput = pipe.ex_mem.ALUOutput;
  mw.IR = pipe.ex_mem.IR;
  mw.ins = { ...ins };
  mw.NPC = pipe.ex_mem.NPC;
  mw.condition = pipe.ex_mem.condition;
  return status;
}

export function wbStage(pipe: Pipeline, cpu: Processor, forwarding: boolean): number {
  const ins = pipe.mem_wb.ins;
  if (!pipe.mem_wb.active) {
    return EMPTY;
  }
  const condition = pipe.mem_wb.condition;
  let status = OK;

  const wb = (r: number, v: bigint): void => {
    if (!forwarding) {
      makeAvailable(cpu, r, v);
    } else if (cpu.rreg[r].source === fROM_MEM) {
      cpu.rreg[r].source = fROM_REGISTER;
      cpu.wreg[r].source = fROM_REGISTER;
    }
  };

  switch (ins.typ) {
    case tLOAD:
    case tFLOAD:
      if (ins.rt !== 0) {
        wb(ins.rt, pipe.mem_wb.LMD);
      }
      break;
    case tREG1I:
    case tREG2I:
    case tREGDI:
      if (ins.rt !== 0) {
        wb(ins.rt, pipe.mem_wb.ALUOutput);
      }
      break;
    case tREGID:
    case tREG2F:
      if (ins.rd !== 0) {
        wb(ins.rd, pipe.mem_wb.ALUOutput);
      }
      break;
    case tREG3:
    case tREG3X:
    case tREG2S:
    case tREG3F:
      if (ins.rd !== 0 && condition) {
        wb(ins.rd, pipe.mem_wb.ALUOutput);
      }
      break;
    case tJUMP:
      if (ins.opcode === i_JAL) {
        wb(31, BigInt(pipe.mem_wb.NPC));
      }
      break;
    case tJREG:
      if (ins.opcode === i_SPECIAL && ins.function === r_JALR) {
        wb(31, BigInt(pipe.mem_wb.NPC));
      }
      break;
    case tHALT:
      status = HALTED;
      break;
  }
  pipe.mem_wb.active = false;
  return status;
}

export function isFatalStatus(status: number): boolean {
  return (
    status === NO_SUCH_CODE_MEMORY ||
    status === UNPREDICTABLE_DELAY_SLOT ||
    status === INTEGER_OVERFLOW ||
    status === UNPREDICTABLE_DIVISION ||
    status === NO_SUCH_DATA_MEMORY ||
    status === DATA_MISALIGNED
  );
}

export function clockTick(
  pipe: Pipeline,
  mips: Processor,
  forwarding: boolean,
  delaySlot: boolean,
  btb: boolean,
  res: Result,
): number {
  // activate WB first as it activates on leading edge
  const status = wbStage(pipe, mips, forwarding);
  if (status === HALTED || pipe.halting) {
    pipe.halting = true;
    let empty = true;
    for (let i = 0; i < pipe.MUL_LATENCY; i++) {
      if (pipe.m[i].active) empty = false;
    }
    for (let i = 0; i < pipe.ADD_LATENCY; i++) {
      if (pipe.a[i].active) empty = false;
    }
    if (pipe.div.active && pipe.div.cycles > 0) empty = false;
    if (pipe.ex_mem.active) empty = false;
    if (pipe.mem_wb.active) empty = false;
    if (empty) {
      res.WB = OK;
      res.MEM = OK;
      res.DIVIDER = OK;
      res.EX = OK;
      res.ID = OK;
      res.IF = OK;
      for (let i = 0; i < pipe.MUL_LATENCY; i++) {
        res.MULTIPLIER[i] = OK;
      }
      for (let i = 0; i < pipe.ADD_LATENCY; i++) {
        res.ADDER[i] = OK;
      }
      return HALTED;
    }
  }

  res.WB = status;
  const memrr = { val: 0 };
  res.MEM = memStage(pipe, mips, forwarding, memrr);
  res.memrr = memrr.val;

  let fatal = isFatalStatus(res.MEM);
  if (!fatal) {
    const mulrr = { val: 0 };
    exMul(pipe, mips, forwarding, mulrr, res.MULTIPLIER);
    res.mulrr = mulrr.val;

    const addrr = { val: 0 };
    exAdd(pipe, mips, forwarding, addrr, res.ADDER);
    res.addrr = addrr.val;

    const divrr = { val: 0 };
    res.DIVIDER = exDiv(pipe, mips, forwarding, divrr);
    res.divrr = divrr.val;
    fatal = isFatalStatus(res.DIVIDER);
  }

  if (!fatal) {
    const exrr = { val: 0 };
    res.EX = exInt(pipe, mips, forwarding, delaySlot, exrr);
    res.exrr = exrr.val;
    fatal = isFatalStatus(res.EX);
  }

  if (!fatal) {
    const idrr = { val: 0 };
    res.ID = idStage(pipe, mips, forwarding, btb, delaySlot, idrr);
    res.idrr = idrr.val;
    fatal = isFatalStatus(res.ID);
  }

  if (!fatal) {
    res.IF = ifStage(pipe, mips, delaySlot, btb);
  }
  if (fatal) pipe.active = false;

  // Copy Write to Read registers
  for (let i = 0; i < 64; i++) {
    mips.rreg[i].val = mips.wreg[i].val;
    mips.rreg[i].source = mips.wreg[i].source;
  }
  return OK;
}
