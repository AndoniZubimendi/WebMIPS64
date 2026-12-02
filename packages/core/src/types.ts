// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Derived from WinMIPS64 by Mike Scott (Apache-2.0,
// https://github.com/mcarrickscott/WinMIPS64) and the fork by Andoni
// Zubimendi (https://github.com/AndoniZubimendi/WinMIPS64).
// Ported from the original C++ types (mytypes.h and WinMIPS64Doc.h).

export const fALSE = 0;
export const tRUE = 1;

// Register access for unavail()
export const accREAD = 0;
export const accWRITE = 1;
export const accBOTH = 2;

// Delimiter() results
export const dENDLINE = 1;
export const dSPACE = 2;
export const dCOMMENT = 3;

export const vACANT = 0;
export const wRITTEN = 1;

// cpu.status
export const cpuRUNNING = 0;
export const cpuSTOPPED = 1;

// History stages
export const stIFETCH = 1;
export const stIDECODE = 2;
export const stINTEX = 3;
export const stADDEX = 4;
export const stMULEX = 5;
export const stDIVEX = 6;
export const stMEMORY = 7;
export const stWRITEB = 8;

// Branch status
export const nOT_A_BRANCH = 0;
export const bRANCH_TAKEN = 1;
export const bRANCH_NOT_TAKEN = 2;

// Stage results / stalls / advisories.
export const OK = 0;
export const RAW = 1;
export const WAW = 2;
export const STALLED = 3;
export const HALTED = 4;
export const STRUCTURAL = 5;
export const WAR = 6;
export const BRANCH_TAKEN_STALL = 7;
export const BRANCH_MISPREDICTED_STALL = 8;
export const DATA_ERR = 9;
export const EMPTY = 10;
export const DIVIDE_BY_ZERO = 11;
export const INTEGER_OVERFLOW = 12;
export const NO_SUCH_DATA_MEMORY = 13;
export const LOADS = 14;
export const STORES = 15;
export const NO_SUCH_CODE_MEMORY = 16;
export const DATA_MISALIGNED = 17;
export const WAITING_FOR_INPUT = 18;
export const UNPREDICTABLE_DELAY_SLOT = 19;
export const UNPREDICTABLE_DIVISION = 20;

// Register status (source)
export const nOT_AVAILABLE = 0;
export const fROM_REGISTER = 1;
export const fROM_MEM = 2;
export const fROM_EX = 3;
export const fROM_ID = 4;
export const fROM_ADD = 5;
export const fROM_MUL = 6;
export const fROM_DIV = 7;

// Assembler instruction formats
export const r_TYPE = 1;
export const i_TYPE = 2;
export const j_TYPE = 3;
export const f_TYPE = 4;
export const m_TYPE = 5;
export const b_TYPE = 6;

// Instruction (sub)types
export const tNOP = 0;
export const tLOAD = 1;
export const tSTORE = 2;
export const tREG1I = 3;
export const tREG2I = 4;
export const tREG2S = 5;
export const tJUMP = 6;
export const tJREG = 7;
export const tHALT = 8;
export const tREG3F = 9;
export const tBRANCH = 10;
export const tREG3 = 11;
export const tREGID = 12;
export const tFLOAD = 13;
export const tFSTORE = 14;
export const tJREGN = 15;
export const tREG2F = 16;
export const tREG3X = 17;
export const tREGDI = 18;
export const tREG2C = 19;
export const tBC = 20;

export const i_SPECIAL = 0x00;
export const i_COP1 = 0x11;
export const i_DOUBLE = 0x11;
export const i_MTC1 = 0x04;
export const i_MFC1 = 0x00;
export const i_BC = 0x08;
export const i_HALT = 0x01;

export const i_J = 0x02;
export const i_JAL = 0x03;
export const i_BEQ = 0x04;
export const i_BNE = 0x05;
export const i_BEQZ = 0x06;
export const i_BNEZ = 0x07;

export const i_DADDI = 0x18;
export const i_DADDIU = 0x19;
export const i_SLTI = 0x0A;
export const i_SLTIU = 0x0B;
export const i_ANDI = 0x0C;
export const i_ORI = 0x0D;
export const i_XORI = 0x0E;
export const i_LUI = 0x0F;

export const i_LB = 0x20;
export const i_LH = 0x21;
export const i_LW = 0x23;
export const i_LBU = 0x24;
export const i_LHU = 0x25;
export const i_LWU = 0x27;
export const i_SB = 0x28;
export const i_SH = 0x29;
export const i_SW = 0x2B;
export const i_L_D = 0x35;
export const i_S_D = 0x3D;
export const i_LD = 0x37;
export const i_SD = 0x3F;

export const r_NOP = 0x00;
export const r_JR = 0x08;
export const r_JALR = 0x09;
export const r_MOVZ = 0x0A;
export const r_MOVN = 0x0B;

export const r_DSLLV = 0x14;
export const r_DSRLV = 0x16;
export const r_DSRAV = 0x17;
export const r_DMUL = 0x1C;
export const r_DMULU = 0x1D;
export const r_DDIV = 0x1E;
export const r_DDIVU = 0x1F;

export const r_AND = 0x24;
export const r_OR = 0x25;
export const r_XOR = 0x26;
export const r_NOR = 0x27;
export const r_SLT = 0x2A;
export const r_SLTU = 0x2B;
export const r_DADD = 0x2C;
export const r_DADDU = 0x2D;
export const r_DSUB = 0x2E;
export const r_DSUBU = 0x2F;

export const r_DSLL = 0x38;
export const r_DSRL = 0x3A;
export const r_DSRA = 0x3B;

export const f_ADD_D = 0x00;
export const f_SUB_D = 0x01;
export const f_MUL_D = 0x02;
export const f_DIV_D = 0x03;
export const f_MOV_D = 0x06;
export const f_CVT_D_L = 0x21;
export const f_CVT_L_D = 0x25;
export const f_C_LT_D = 0x3C;
export const f_C_LE_D = 0x3E;
export const f_C_EQ_D = 0x32;

export function sI(x: number): number {
  return (x << 26) >>> 0;
}
export function sR(x: number): number {
  return ((x | (i_SPECIAL << 26)) >>> 0);
}
export function sF(x: number): number {
  return ((x | (i_COP1 << 26) | (i_DOUBLE << 21)) >>> 0);
}

export const sMTC1 = ((i_COP1 << 26) | (i_MTC1 << 21)) >>> 0;
export const sMFC1 = ((i_COP1 << 26) | (i_MFC1 << 21)) >>> 0;
export const sBC1F = ((i_COP1 << 26) | (i_BC << 21)) >>> 0;
export const sBC1T = (((i_COP1 << 26) | (i_BC << 21) | (1 << 16)) >>> 0);

// CODEORDATA
export const segCODE = 1;
export const segDATA = 2;

export const sTEP = 8;
export const mMIO = 0x10000;
export const gSXY = 50;

// WHITE = RGB(255,255,255) as a Windows COLORREF (0x00BBGGRR)
export const colWHITE = 0x00FFFFFF;

export const minCodeBits = 8;
export const maxCodeBits = 13;
export const minDataBits = 4;
export const maxDataBits = 11;
export const minAddLatency = 2;
export const maxAddLatency = 8;
export const minMulLatency = 2;
export const maxMulLatency = 8;
export const minDivLatency = 10;
export const maxDivLatency = 30;
export const symTabSize = 1000;
export const maxLine = 200;

export interface Result {
  IF: number;
  ID: number;
  EX: number;
  MEM: number;
  WB: number;
  DIVIDER: number;
  ADDER: number[]; // 10 elements
  MULTIPLIER: number[]; // 10 elements
  idrr: number;
  exrr: number;
  memrr: number;
  addrr: number;
  mulrr: number;
  divrr: number;
}

export function createResult(): Result {
  return {
    IF: 0,
    ID: 0,
    EX: 0,
    MEM: 0,
    WB: 0,
    DIVIDER: 0,
    ADDER: new Array(10).fill(0),
    MULTIPLIER: new Array(10).fill(0),
    idrr: 0,
    exrr: 0,
    memrr: 0,
    addrr: 0,
    mulrr: 0,
    divrr: 0,
  };
}

export interface Instruction {
  typ: number;
  function: number;
  opcode: number;
  tf: number;
  target: number;
  rs: number;
  rt: number;
  rd: number;
  src1: number;
  src2: number;
  Imm: number; // int32
}

export function createInstruction(): Instruction {
  return {
    typ: 0,
    function: 0,
    opcode: 0,
    tf: 0,
    target: 0,
    rs: 0,
    rt: 0,
    rd: 0,
    src1: 0,
    src2: 0,
    Imm: 0,
  };
}

export interface Reg {
  val: bigint; // uint64
  source: number; // int32
}

export function createReg(): Reg {
  return {
    val: 0n,
    source: fROM_REGISTER,
  };
}

export interface IfIDReg {
  IR: number; // uint32
  ins: Instruction;
  NPC: number; // uint32
  active: boolean;
  predicted: boolean;
  in_delay_slot: boolean;
}

export function createIfIDReg(): IfIDReg {
  return {
    IR: 0,
    ins: createInstruction(),
    NPC: 0,
    active: false,
    predicted: false,
    in_delay_slot: false,
  };
}

export interface IdEXReg {
  IR: number; // uint32
  ins: Instruction;
  rA: number;
  rB: number;
  NPC: number; // uint32
  ALUOutput: bigint; // uint64
  Imm: number; // int32
  active: boolean;
  cycles: number;
}

export function createIdEXReg(): IdEXReg {
  return {
    IR: 0,
    ins: createInstruction(),
    rA: 0,
    rB: 0,
    NPC: 0,
    ALUOutput: 0n,
    Imm: 0,
    active: false,
    cycles: 0,
  };
}

export interface ExMEMReg {
  IR: number; // uint32
  ins: Instruction;
  rB: number;
  ALUOutput: bigint; // uint64
  NPC: number; // uint32
  active: boolean;
  condition: boolean;
}

export function createExMEMReg(): ExMEMReg {
  return {
    IR: 0,
    ins: createInstruction(),
    rB: 0,
    ALUOutput: 0n,
    NPC: 0,
    active: false,
    condition: false,
  };
}

export interface MemWBReg {
  IR: number; // uint32
  ins: Instruction;
  ALUOutput: bigint; // uint64
  LMD: bigint; // uint64
  NPC: number; // uint32
  active: boolean;
  condition: boolean;
}

export function createMemWBReg(): MemWBReg {
  return {
    IR: 0,
    ins: createInstruction(),
    ALUOutput: 0n,
    LMD: 0n,
    NPC: 0,
    active: false,
    condition: false,
  };
}

export interface Pipeline {
  active: boolean;
  halting: boolean;
  branch: boolean;
  next_is_delay_slot: boolean;
  destination: number; // uint32
  ADD_LATENCY: number;
  MUL_LATENCY: number;
  DIV_LATENCY: number;

  if_id: IfIDReg;
  integer: IdEXReg;
  m: IdEXReg[]; // [10]
  a: IdEXReg[]; // [10]
  div: IdEXReg;
  ex_mem: ExMEMReg;
  mem_wb: MemWBReg;
}

export function createPipeline(): Pipeline {
  return {
    active: false,
    halting: false,
    branch: false,
    next_is_delay_slot: false,
    destination: 0,
    ADD_LATENCY: 4,
    MUL_LATENCY: 7,
    DIV_LATENCY: 24,
    if_id: createIfIDReg(),
    integer: createIdEXReg(),
    m: Array.from({ length: 10 }, () => createIdEXReg()),
    a: Array.from({ length: 10 }, () => createIdEXReg()),
    div: createIdEXReg(),
    ex_mem: createExMEMReg(),
    mem_wb: createMemWBReg(),
  };
}

export interface SymbolEntry {
  symb: Uint8Array;
  value: number; // uint32
}

export interface Processor {
  status: number;
  codesize: number; // uint32
  datasize: number; // uint32
  code: Uint8Array;
  cstat: Uint8Array;
  data: Uint8Array;
  dstat: Uint8Array;
  mm: Uint8Array; // 16 bytes
  screen: Uint32Array; // 2500
  nlines: number;
  ncols: number;
  drawit: boolean;
  Terminal: Uint8Array;
  keyboard: number; // uint32
  PC: number; // uint32
  rreg: Reg[]; // 64
  wreg: Reg[]; // 64
  fp_cc: boolean;
}

export function createProcessor(): Processor {
  return {
    status: cpuRUNNING,
    codesize: 0,
    datasize: 0,
    code: new Uint8Array(0),
    cstat: new Uint8Array(0),
    data: new Uint8Array(0),
    dstat: new Uint8Array(0),
    mm: new Uint8Array(16),
    screen: new Uint32Array(gSXY * gSXY),
    nlines: 0,
    ncols: 0,
    drawit: false,
    Terminal: new Uint8Array(0),
    keyboard: 0,
    PC: 0,
    rreg: Array.from({ length: 64 }, () => createReg()),
    wreg: Array.from({ length: 64 }, () => createReg()),
    fp_cc: false,
  };
}
