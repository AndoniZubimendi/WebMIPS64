// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Utility functions for instruction parsing, symbol table lookup, register parsing,
// and opcode tables. Ported from the original WinMIPS64 utilities (utils.cpp, asm.cpp).

import { cStrtod, cStrtoul32, strtoint64 } from './int64';
import {
  b_TYPE,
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
  f_TYPE,
  type Instruction,
  i_ANDI,
  i_BC,
  i_BEQ,
  i_BEQZ,
  i_BNE,
  i_BNEZ,
  i_COP1,
  i_DADDI,
  i_DADDIU,
  i_DOUBLE,
  i_HALT,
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
  i_MFC1,
  i_MTC1,
  i_ORI,
  i_S_D,
  i_SB,
  i_SD,
  i_SH,
  i_SLTI,
  i_SLTIU,
  i_SPECIAL,
  i_SW,
  i_TYPE,
  i_XORI,
  j_TYPE,
  m_TYPE,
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
  r_NOP,
  r_NOR,
  r_OR,
  r_SLT,
  r_SLTU,
  r_TYPE,
  r_XOR,
  type SymbolEntry,
  sBC1F,
  sBC1T,
  sF,
  sI,
  sMFC1,
  sMTC1,
  sR,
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
} from './types';

export const nilp = -1;

export function at(b: Uint8Array, p: number): number {
  if (p < 0 || p >= b.length) return 0;
  return b[p];
}

export function cIsDigit(c: number): boolean {
  return c >= 48 && c <= 57; // '0'..'9'
}

export function cIsAlpha(c: number): boolean {
  return (c >= 97 && c <= 122) || (c >= 65 && c <= 90);
}

export function cIsAlnum(c: number): boolean {
  return cIsDigit(c) || cIsAlpha(c);
}

export function cIsSpace(c: number): boolean {
  return c === 32 || (c >= 9 && c <= 13);
}

export function cToLower(c: number): number {
  if (c >= 65 && c <= 90) return c + 32;
  return c;
}

export function bits(num: number): number {
  let r = 0;
  let n = num;
  while (true) {
    n >>= 1;
    if (n === 0) break;
    r++;
  }
  return r;
}

export function inRange(num: number, mask: number): boolean {
  const u = num >>> 0;
  const m = mask >>> 0;
  const n = num << 0; // signed 32-bit int
  if (n >= 0 && (u & m) >>> 0 !== u) {
    return false;
  }
  if (n < 0 && (u | m) >>> 0 !== 0xffffffff) {
    return false;
  }
  return true;
}

export function alignment(ptr: number, num: number): number {
  let r = ptr;
  const t = r % num;
  if (t > 0) {
    r += num - t;
  }
  return r;
}

export function delimiter(c: number): number {
  if (c === 59 || c === 35) {
    // ';' or '#'
    return 3; // dCOMMENT
  }
  if (c === 0 || c === 10) {
    // NUL or '\n'
    return 1; // dENDLINE
  }
  if (c === 32 || c === 9) {
    // ' ' or '\t'
    return 2; // dSPACE
  }
  return 0;
}

export function compare(b: Uint8Array, p: number, s: Uint8Array | string): number {
  if (p === nilp) return 0;
  const sBytes = typeof s === 'string' ? new TextEncoder().encode(s) : s;
  let incr = 0;
  let j = 0;
  const sat = (idx: number) => (idx < sBytes.length ? sBytes[idx] : 0);
  while (sat(j) === at(b, p)) {
    if (sat(j) === 0) break;
    p++;
    j++;
    incr++;
  }
  if (sat(j) === 0 && !cIsAlnum(at(b, p))) {
    return incr;
  }
  return 0;
}

export function skipover(b: Uint8Array, p: number, c: number): number {
  let cur = p;
  while (at(b, cur) !== c) {
    const res = delimiter(at(b, cur));
    if (res === 1 || res === 3) {
      // dENDLINE || dCOMMENT
      return nilp;
    }
    if (c === 44 && at(b, cur) === 40) {
      // c == ',' && at == '('
      return nilp;
    }
    cur++;
  }
  cur++;
  return cur;
}

export function skip(b: Uint8Array, p: number, c: number): number {
  const ptr = eatwhite(b, p);
  if (ptr === nilp) return nilp;
  if (at(b, ptr) !== c) return nilp;
  return ptr + 1;
}

export function isSymbol(b: Uint8Array, start: number): number {
  let l = 0;
  let p = start;
  while (delimiter(at(b, p)) === 0) {
    p++;
    l++;
  }
  p--;
  l--;
  if (at(b, p) === 58) {
    // ':'
    return l;
  }
  return 0;
}

export function eatwhite(b: Uint8Array, p: number): number {
  if (p === nilp) return nilp;
  let cur = p;
  while (at(b, cur) === 32 || at(b, cur) === 9) {
    cur++;
  }
  const c = at(b, cur);
  if (c === 0 || c === 59 || c === 35 || c === 10) {
    // 0, ';', '#', '\n'
    return nilp;
  }
  return cur;
}

export function cAtoi(b: Uint8Array, p: number): number {
  let cur = p;
  while (cIsSpace(at(b, cur))) {
    cur++;
  }
  let neg = false;
  if (at(b, cur) === 45 || at(b, cur) === 43) {
    // '-' or '+'
    neg = at(b, cur) === 45;
    cur++;
  }
  let n = 0n;
  const limit = 1n << 40n;
  while (cIsDigit(at(b, cur))) {
    n = n * 10n + BigInt(at(b, cur) - 48);
    if (n > limit) {
      n = limit;
    }
    cur++;
  }
  if (neg) n = -n;
  return Number(BigInt.asIntN(32, n));
}

export function hasPrefix(b: Uint8Array, p: number, s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    if (at(b, p + i) !== s.charCodeAt(i)) {
      return false;
    }
  }
  return true;
}

export function getreg(b: Uint8Array, pp: { val: number }): number {
  let ptr = eatwhite(b, pp.val);
  pp.val = ptr;
  if (ptr === nilp) return -1;
  const ch = cToLower(at(b, ptr));
  if (ch !== 114 && ch !== 36) {
    // 'r' && '$'
    return -1;
  }
  ptr++;
  pp.val = ptr;
  if (ch === 114 && !cIsDigit(at(b, ptr))) {
    // 'r' and !digit
    return -1;
  }
  let typ = 0;
  if (hasPrefix(b, ptr, 'zero')) {
    pp.val = ptr + 4;
    return 0;
  } else if (hasPrefix(b, ptr, 'at')) {
    pp.val = ptr + 2;
    return 1;
  } else if (hasPrefix(b, ptr, 'gp')) {
    pp.val = ptr + 2;
    return 28;
  } else if (hasPrefix(b, ptr, 'sp')) {
    pp.val = ptr + 2;
    return 29;
  } else if (hasPrefix(b, ptr, 'fp')) {
    pp.val = ptr + 2;
    return 30;
  } else if (hasPrefix(b, ptr, 'ra')) {
    pp.val = ptr + 2;
    return 31;
  }

  if (hasPrefix(b, ptr, 'v')) {
    typ = 1;
    ptr++;
  } else if (hasPrefix(b, ptr, 'a')) {
    typ = 2;
    ptr++;
  } else if (hasPrefix(b, ptr, 't')) {
    typ = 3;
    ptr++;
  } else if (hasPrefix(b, ptr, 's')) {
    typ = 4;
    ptr++;
  } else if (hasPrefix(b, ptr, 'k')) {
    typ = 5;
    ptr++;
  }

  let n = cAtoi(b, ptr);
  ptr++;
  while (cIsDigit(at(b, ptr))) {
    ptr++;
  }
  pp.val = ptr;

  switch (typ) {
    case 1:
      if (n < 0 || n > 1) return -1;
      n += 2;
      break;
    case 2:
      if (n < 0 || n > 3) return -1;
      n += 4;
      break;
    case 3:
      if (n < 0 || n > 9) return -1;
      if (n < 8) n += 8;
      else n += 16;
      break;
    case 4:
      if (n < 0 || n > 7) return -1;
      n += 16;
      break;
    case 5:
      if (n < 0 || n > 1) return -1;
      n += 26;
      break;
  }
  if (n < 0 || n > 31) return -1;
  return n;
}

export function fgetreg(b: Uint8Array, pp: { val: number }): number {
  let ptr = eatwhite(b, pp.val);
  pp.val = ptr;
  if (ptr === nilp) return -1;
  if (cToLower(at(b, ptr)) !== 102) {
    // 'f'
    return -1;
  }
  ptr++;
  pp.val = ptr;
  if (!cIsDigit(at(b, ptr))) return -1;
  const n = cAtoi(b, ptr);
  ptr++;
  while (cIsDigit(at(b, ptr))) {
    ptr++;
  }
  pp.val = ptr;
  if (n < 0 || n > 31) return -1;
  return n;
}

export function getnum(b: Uint8Array, pp: { val: number }, n: { val: number }): boolean {
  let sign = 1;
  let ptr = eatwhite(b, pp.val);
  pp.val = ptr;
  if (ptr === nilp) return false;
  const c = at(b, ptr);
  if (!cIsDigit(c) && c !== 45 && c !== 43) {
    // '-' or '+'
    return false;
  }
  if (at(b, ptr) === 45) {
    // '-'
    sign = -1;
    ptr++;
  } else if (at(b, ptr) === 43) {
    // '+'
    ptr++;
  }
  const endObj = { end: 0 };
  const raw = cStrtoul32(b, ptr, endObj);
  pp.val = endObj.end;
  let res = raw;
  if (sign === -1) {
    res = -res >>> 0;
  }
  n.val = res >>> 0;
  return true;
}

export function getsym(
  table: SymbolEntry[],
  b: Uint8Array,
  pp: { val: number },
  n: { val: number },
  scope = '',
): boolean {
  let ptr = eatwhite(b, pp.val);
  pp.val = ptr;
  if (ptr === nilp) return false;
  const m = { val: 0 };
  if (getnum(b, pp, m)) {
    n.val = m.val;
    return true;
  }
  ptr = pp.val;

  // Etiquetas locales: `.nombre` se resuelve dentro del ámbito de la última
  // etiqueta global, igual que en QtMips64.
  if (scope !== '' && at(b, ptr) === 46) {
    // '.'
    let end = ptr;
    while (delimiter(at(b, end)) === 0 && at(b, end) !== 43 && at(b, end) !== 45) {
      end++;
    }
    const prefix = new TextEncoder().encode(`${scope}:`);
    const full = new Uint8Array(prefix.length + (end - ptr));
    full.set(prefix, 0);
    full.set(b.subarray(ptr, end), prefix.length);
    const same = (a: Uint8Array, c: Uint8Array): boolean => {
      if (a.length !== c.length) return false;
      for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) return false;
      return true;
    };
    for (const entry of table) {
      if (!same(entry.symb, full)) continue;
      n.val = entry.value;
      pp.val = end;
      const p2 = eatwhite(b, end);
      if (p2 !== nilp) {
        pp.val = p2;
        if (at(b, p2) === 45 || at(b, p2) === 43) {
          if (getnum(b, pp, m)) n.val = (n.val + m.val) >>> 0;
        }
      }
      return true;
    }
    return false;
  }

  for (let k = 0; k < table.length; k++) {
    const incr = compare(b, ptr, table[k].symb);
    if (incr !== 0) {
      n.val = table[k].value;
      ptr += incr;
      pp.val = ptr;
      if (eatwhite(b, ptr) === nilp) {
        return true;
      }
      ptr = eatwhite(b, ptr);
      pp.val = ptr;
      if (at(b, ptr) === 45 || at(b, ptr) === 43) {
        // '-' or '+'
        if (getnum(b, pp, m)) {
          n.val = (n.val + m.val) >>> 0;
        }
      }
      return true;
    }
  }
  return false;
}

export function getfullnum(b: Uint8Array, pp: { val: number }, num: { val: bigint }): boolean {
  num.val = 0n;
  const ptr = eatwhite(b, pp.val);
  pp.val = ptr;
  if (ptr === nilp) return false;
  const c = at(b, ptr);
  if (!cIsDigit(c) && c !== 45 && c !== 43) {
    // '-' or '+'
    return false;
  }
  const endObj = { end: 0 };
  num.val = strtoint64(b, ptr, endObj, 0);
  pp.val = endObj.end;
  return true;
}

export function getdouble(b: Uint8Array, pp: { val: number }, num: { val: number }): boolean {
  const ptr = eatwhite(b, pp.val);
  pp.val = ptr;
  if (ptr === nilp) return false;
  const c = at(b, ptr);
  if (!cIsDigit(c) && c !== 46 && c !== 45 && c !== 43) {
    // '.', '-', '+'
    return false;
  }
  const [v, n] = cStrtod(b, ptr);
  pp.val = ptr + n;
  num.val = v;
  return true;
}

export const conventionRegisterName: readonly string[] = [
  '0 ',
  'at',
  'v0',
  'v1',
  'a0',
  'a1',
  'a2',
  'a3',
  't0',
  't1',
  't2',
  't3',
  't4',
  't5',
  't6',
  't7',
  's0',
  's1',
  's2',
  's3',
  's4',
  's5',
  's6',
  's7',
  't8',
  't9',
  'k0',
  'k1',
  'gp',
  'sp',
  'fp',
  'ra',
];

export function registerName(regnum: number, asNumber: boolean): string {
  if (asNumber) {
    return `R${regnum.toString()}`;
  }
  let n = conventionRegisterName[regnum];
  if (n === '0 ') {
    n = '0';
  }
  return `$${n}`;
}

export interface OpCodeInfo {
  name: string;
  typ: number;
  subtype: number;
  opCode: number;
}

export const codes: readonly OpCodeInfo[] = [
  { name: 'lb', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LB) },
  { name: 'lbu', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LBU) },
  { name: 'sb', typ: i_TYPE, subtype: tSTORE, opCode: sI(i_SB) },
  { name: 'lh', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LH) },
  { name: 'lhu', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LHU) },
  { name: 'sh', typ: i_TYPE, subtype: tSTORE, opCode: sI(i_SH) },
  { name: 'lw', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LW) },
  { name: 'lwu', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LWU) },
  { name: 'sw', typ: i_TYPE, subtype: tSTORE, opCode: sI(i_SW) },
  { name: 'ld', typ: i_TYPE, subtype: tLOAD, opCode: sI(i_LD) },
  { name: 'sd', typ: i_TYPE, subtype: tSTORE, opCode: sI(i_SD) },
  { name: 'l.d', typ: i_TYPE, subtype: tFLOAD, opCode: sI(i_L_D) },
  { name: 's.d', typ: i_TYPE, subtype: tFSTORE, opCode: sI(i_S_D) },
  { name: 'halt', typ: i_TYPE, subtype: tHALT, opCode: sI(i_HALT) },

  { name: 'daddi', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_DADDI) },
  { name: 'daddui', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_DADDIU) },
  { name: 'andi', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_ANDI) },
  { name: 'ori', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_ORI) },
  { name: 'xori', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_XORI) },
  { name: 'lui', typ: i_TYPE, subtype: tREG1I, opCode: sI(i_LUI) },

  { name: 'slti', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_SLTI) },
  { name: 'sltiu', typ: i_TYPE, subtype: tREG2I, opCode: sI(i_SLTIU) },

  { name: 'beq', typ: i_TYPE, subtype: tBRANCH, opCode: sI(i_BEQ) },
  { name: 'bne', typ: i_TYPE, subtype: tBRANCH, opCode: sI(i_BNE) },
  { name: 'beqz', typ: i_TYPE, subtype: tJREGN, opCode: sI(i_BEQZ) },
  { name: 'bnez', typ: i_TYPE, subtype: tJREGN, opCode: sI(i_BNEZ) },

  { name: 'j', typ: j_TYPE, subtype: tJUMP, opCode: sI(i_J) },
  { name: 'jr', typ: r_TYPE, subtype: tJREG, opCode: sR(r_JR) },
  { name: 'jal', typ: j_TYPE, subtype: tJUMP, opCode: sI(i_JAL) },
  { name: 'jalr', typ: r_TYPE, subtype: tJREG, opCode: sR(r_JALR) },

  { name: 'dsll', typ: r_TYPE, subtype: tREG2S, opCode: sR(r_DSLL) },
  { name: 'dsrl', typ: r_TYPE, subtype: tREG2S, opCode: sR(r_DSRL) },
  { name: 'dsra', typ: r_TYPE, subtype: tREG2S, opCode: sR(r_DSRA) },
  { name: 'dsllv', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DSLLV) },
  { name: 'dsrlv', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DSRLV) },
  { name: 'dsrav', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DSRAV) },
  { name: 'movz', typ: r_TYPE, subtype: tREG3, opCode: sR(r_MOVZ) },
  { name: 'movn', typ: r_TYPE, subtype: tREG3, opCode: sR(r_MOVN) },
  { name: 'nop', typ: r_TYPE, subtype: tNOP, opCode: sR(r_NOP) },
  { name: 'and', typ: r_TYPE, subtype: tREG3, opCode: sR(r_AND) },
  { name: 'or', typ: r_TYPE, subtype: tREG3, opCode: sR(r_OR) },
  { name: 'nor', typ: r_TYPE, subtype: tREG3, opCode: sR(r_NOR) },
  { name: 'xor', typ: r_TYPE, subtype: tREG3, opCode: sR(r_XOR) },
  { name: 'slt', typ: r_TYPE, subtype: tREG3, opCode: sR(r_SLT) },
  { name: 'sltu', typ: r_TYPE, subtype: tREG3, opCode: sR(r_SLTU) },

  { name: 'dadd', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DADD) },
  { name: 'daddu', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DADDU) },
  { name: 'dsub', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DSUB) },
  { name: 'dsubu', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DSUBU) },

  { name: 'dmul', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DMUL) },
  { name: 'dmulu', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DMULU) },
  { name: 'ddiv', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DDIV) },
  { name: 'ddivu', typ: r_TYPE, subtype: tREG3, opCode: sR(r_DDIVU) },

  { name: 'add.d', typ: f_TYPE, subtype: tREG3F, opCode: sF(f_ADD_D) },
  { name: 'sub.d', typ: f_TYPE, subtype: tREG3F, opCode: sF(f_SUB_D) },
  { name: 'mul.d', typ: f_TYPE, subtype: tREG3F, opCode: sF(f_MUL_D) },
  { name: 'div.d', typ: f_TYPE, subtype: tREG3F, opCode: sF(f_DIV_D) },
  { name: 'mov.d', typ: f_TYPE, subtype: tREG2F, opCode: sF(f_MOV_D) },
  { name: 'cvt.d.l', typ: f_TYPE, subtype: tREG2F, opCode: sF(f_CVT_D_L) },
  { name: 'cvt.l.d', typ: f_TYPE, subtype: tREG2F, opCode: sF(f_CVT_L_D) },
  { name: 'c.lt.d', typ: f_TYPE, subtype: tREG2C, opCode: sF(f_C_LT_D) },
  { name: 'c.le.d', typ: f_TYPE, subtype: tREG2C, opCode: sF(f_C_LE_D) },
  { name: 'c.eq.d', typ: f_TYPE, subtype: tREG2C, opCode: sF(f_C_EQ_D) },

  { name: 'bc1f', typ: b_TYPE, subtype: tBC, opCode: sBC1F },
  { name: 'bc1t', typ: b_TYPE, subtype: tBC, opCode: sBC1T },
  { name: 'mtc1', typ: m_TYPE, subtype: tREGID, opCode: sMTC1 },
  { name: 'mfc1', typ: m_TYPE, subtype: tREGDI, opCode: sMFC1 },
];

export function getType(instruct: number): number {
  const u = instruct >>> 0;
  const opcode = u >>> 26;
  if (opcode === i_SPECIAL) {
    const fn = u & 0x3f;
    let typ = tREG3;
    if (fn === r_DMULU || fn === r_DMUL || fn === r_DDIV || fn === r_DDIVU) {
      typ = tREG3X;
    }
    if (fn === r_DSRL || fn === r_DSRA || fn === r_DSLL) {
      typ = tREG2S;
    }
    if (fn === r_JR || fn === r_JALR) {
      typ = tJREG;
    }
    if (fn === r_NOP) {
      typ = tNOP;
    }
    return typ;
  }
  if (opcode === i_COP1) {
    let typ = 0;
    const fmt = (u >>> 21) & 0x1f;
    const fn = u & 0x3f;
    if (fmt === i_DOUBLE) {
      typ = tREG3F;
      if (fn === f_CVT_L_D || fn === f_CVT_D_L || fn === f_MOV_D) {
        typ = tREG2F;
      }
      if (fn === f_C_LT_D || fn === f_C_LE_D || fn === f_C_EQ_D) {
        typ = tREG2C;
      }
    }
    if (fmt === i_MTC1) {
      typ = tREGID;
    }
    if (fmt === i_MFC1) {
      typ = tREGDI;
    }
    if (fmt === i_BC) {
      typ = tBC;
    }
    return typ;
  }
  let typ = tREG2I;
  if (opcode === i_J || opcode === i_JAL) {
    typ = tJUMP;
  }
  if (opcode === i_LUI) {
    typ = tREG1I;
  }
  const op3 = opcode >> 3;
  if (op3 === 0x4 || opcode === i_LD) {
    typ = tLOAD;
  }
  if (op3 === 0x5 || opcode === i_SD) {
    typ = tSTORE;
  }
  if (opcode === i_L_D) {
    typ = tFLOAD;
  }
  if (opcode === i_S_D) {
    typ = tFSTORE;
  }
  if (opcode === i_BEQ || opcode === i_BNE) {
    typ = tBRANCH;
  }
  if (opcode === i_BEQZ || opcode === i_BNEZ) {
    typ = tJREGN;
  }
  if (opcode === i_HALT) {
    typ = tHALT;
  }
  return typ;
}

export function parseInstruction(instruct: number, ins: Instruction): number {
  const u = instruct >>> 0;
  const typ = getType(u);
  ins.opcode = u >>> 26;
  ins.typ = typ;
  ins.function = u & 0x3f;

  const r1 = (u >>> 16) & 0x1f;
  const r2 = (u >>> 21) & 0x1f;
  const r3 = (u >>> 11) & 0x1f;
  const r4 = (u >>> 6) & 0x1f;

  ins.target = -1;
  ins.src1 = -1;
  ins.src2 = -1;
  ins.tf = (u >>> 16) & 0x01;

  // Sign extended immediate
  ins.Imm = ((u & 0xffff) << 16) >> 16;

  switch (typ) {
    case tREG3:
    case tREG3X:
      ins.rt = r1;
      ins.src1 = r1;
      ins.rs = r2;
      ins.src2 = r2;
      ins.rd = r3;
      ins.target = r3;
      break;
    case tREG2I:
      ins.rt = r1;
      ins.rs = r2;
      ins.src2 = r2;
      ins.rd = -1;
      ins.target = r1;
      break;
    case tREG1I:
      ins.rt = r1;
      ins.rs = -1;
      ins.rd = -1;
      ins.target = r1;
      break;
    case tLOAD:
      ins.rt = r1;
      ins.rs = r2;
      ins.src2 = r2;
      ins.rd = -1;
      ins.target = r1;
      break;
    case tSTORE:
      ins.rt = r1;
      ins.src1 = r1;
      ins.rs = r2;
      ins.src2 = r2;
      ins.rd = -1;
      break;
    case tFSTORE:
      ins.rs = r2;
      ins.src1 = r2;
      ins.rt = r1 + 32;
      ins.src2 = r1 + 32;
      ins.rd = -1;
      break;
    case tFLOAD:
      ins.rs = r2;
      ins.src2 = r2;
      ins.rt = r1 + 32;
      ins.rd = -1;
      ins.target = ins.rt;
      break;
    case tREG3F:
      ins.rs = r3 + 32;
      ins.src1 = r3 + 32;
      ins.rd = r4 + 32;
      ins.rt = r1 + 32;
      ins.src2 = r1 + 32;
      ins.target = ins.rd;
      break;
    case tREG2F:
      ins.rs = r3 + 32;
      ins.src1 = r3 + 32;
      ins.rt = -1;
      ins.rd = r4 + 32;
      ins.target = ins.rd;
      break;
    case tREG2C:
      ins.rs = r3 + 32;
      ins.src1 = r3 + 32;
      ins.rt = r1 + 32;
      ins.src2 = r1 + 32;
      ins.rd = -1;
      break;
    case tREGID:
      ins.rs = -1;
      ins.rt = r1;
      ins.src1 = r1;
      ins.rd = r3 + 32;
      ins.target = ins.rd;
      break;
    case tREGDI:
      ins.rs = -1;
      ins.rt = r1;
      ins.rd = r3 + 32;
      ins.src1 = r3 + 32;
      ins.target = ins.rt;
      break;
    case tJUMP:
      ins.rt = -1;
      ins.rs = -1;
      ins.rd = -1;
      ins.Imm = ((u & 0x3ffffff) << 6) >> 6;
      if (ins.opcode === i_JAL) {
        ins.target = 31;
      }
      break;
    case tJREG:
      ins.rt = r1;
      ins.src1 = r1;
      ins.rs = -1;
      ins.rd = -1;
      if (ins.opcode === i_SPECIAL && ins.function === r_JALR) {
        ins.target = 31;
      }
      break;
    case tREG2S:
      ins.rt = -1;
      ins.rs = r2;
      ins.src2 = r2;
      ins.rd = r3;
      ins.target = r3;
      ins.Imm = (u >>> 6) & 0x1f;
      break;
    case tJREGN:
      ins.rt = r1;
      ins.src1 = r1;
      ins.rs = -1;
      ins.rd = -1;
      break;
    case tBRANCH:
      ins.rt = r1;
      ins.src1 = r1;
      ins.rs = r2;
      ins.src2 = r2;
      ins.rd = -1;
      break;
    default: // HALT, NOP, BC
      ins.rt = -1;
      ins.rs = -1;
      ins.rd = -1;
  }
  return typ;
}
