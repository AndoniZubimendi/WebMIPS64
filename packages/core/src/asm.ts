// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// Two-pass MIPS64 assembler, ported from the original WinMIPS64 assembler (asm.cpp).

import { u64 } from './int64';
import { unpack, unpack16, unpack32 } from './memory';
import {
  b_TYPE,
  f_TYPE,
  i_TYPE,
  j_TYPE,
  m_TYPE,
  maxLine,
  r_TYPE,
  type SymbolEntry,
  segCODE,
  segDATA,
  sTEP,
  symTabSize,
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
  tREGDI,
  tREGID,
  tSTORE,
  wRITTEN,
} from './types';
import {
  alignment,
  at,
  codes,
  compare,
  cToLower,
  delimiter,
  eatwhite,
  fgetreg,
  getdouble,
  getfullnum,
  getnum,
  getreg,
  getsym,
  inRange,
  isSymbol,
  nilp,
  skip,
  skipover,
} from './utils';

export const directives: readonly string[] = [
  '.space',
  '.asciiz',
  '.align',
  '.word',
  '.byte',
  '.ascii',
  '.global',
  '.data',
  '.text',
  '.org',
  '.word32',
  '.word16',
  '.double',
  '.code',
];

export interface AsmError {
  line: number;
  code: string;
  text: string;
}

export interface AssemblerState {
  CODEORDATA: number;
  codeptr: number;
  dataptr: number;
  CODESIZE: number;
  DATASIZE: number;
  codeTable: SymbolEntry[];
  dataTable: SymbolEntry[];
  codelines: string[];
  codelinenumbers: number[];
  datalines: string[];
  assembly: string[];
  mnemonic: string[];
  /** Símbolos declarados con .global, para validarlos al final de la 1ra pasada. */
  declaredGlobals: { name: string; line: number }[];
  /** Etiqueta global actual, para resolver etiquetas locales `.nombre`. */
  scope: string;
  /** Número de línea que se está procesando (para diagnósticos). */
  currentLineNumber: number;
  /** Línea fuente original de la segunda pasada, sin padding ni tabs expandidos. */
  currentLine: string;
  cpu: {
    code: Uint8Array;
    cstat: Uint8Array;
    data: Uint8Array;
    dstat: Uint8Array;
  };
}

export function createAssemblerState(codesize: number, datasize: number): AssemblerState {
  const numCodeWords = codesize / 4;
  const numDataWords = datasize / sTEP;
  return {
    CODEORDATA: 0,
    codeptr: 0,
    dataptr: 0,
    CODESIZE: codesize,
    DATASIZE: datasize,
    codeTable: [],
    dataTable: [],
    codelines: new Array(numCodeWords).fill(''),
    codelinenumbers: new Array(numCodeWords).fill(0),
    datalines: new Array(numDataWords).fill(''),
    assembly: new Array(numCodeWords).fill(''),
    mnemonic: new Array(numCodeWords).fill(''),
    declaredGlobals: [],
    scope: '',
    currentLineNumber: 0,
    currentLine: '',
    cpu: {
      code: new Uint8Array(codesize),
      cstat: new Uint8Array(codesize),
      data: new Uint8Array(datasize),
      dstat: new Uint8Array(datasize),
    },
  };
}

export function cstr(b: Uint8Array, p: number): string {
  if (p < 0 || p >= b.length) return '';
  let e = p;
  while (e < b.length && b[e] !== 0) {
    e++;
  }
  return new TextDecoder().decode(b.subarray(p, e));
}

export function cstrN(b: Uint8Array, p: number, n: number): string {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = at(b, p + i);
    if (c === 0) break;
    out.push(c);
  }
  return new TextDecoder().decode(new Uint8Array(out));
}

export function mygets(
  src: Uint8Array,
  pos: { val: number },
  max: number,
): [Uint8Array | null, number] {
  const line: number[] = [];
  let i = 0;
  let ch = 0;
  while (true) {
    if (pos.val >= src.length) {
      if (i === 0) {
        return [null, 1];
      }
      break;
    }
    ch = src[pos.val];
    pos.val++;
    if (i < max - 3) {
      line.push(ch);
      i++;
    } else {
      line.push(10); // '\n'
      while (true) {
        if (pos.val >= src.length) break;
        ch = src[pos.val];
        pos.val++;
        if (ch === 10 || ch === 0) break;
      }
      return [new Uint8Array(line), -1];
    }
    if (ch === 10 || ch === 0) break;
  }
  if (ch !== 10) {
    line.push(10);
  }
  return [new Uint8Array(line), 0];
}

export function textMode(t: string): Uint8Array {
  const eof = t.indexOf('\x1a'); // Ctrl-Z marca fin de archivo
  if (eof >= 0) t = t.slice(0, eof);
  t = t.replace(/\r\n/g, '\n');
  // La fuente es texto Unicode: hay que codificarla como UTF-8, no truncar
  // cada code unit a un byte (eso rompía los acentos y otros caracteres).
  return new TextEncoder().encode(t);
}

export function instructionIndex(b: Uint8Array, p: number): number {
  if (p === nilp) return -1;
  const text: number[] = [];
  let i = 0;
  let cur = p;
  while (i < 10 && delimiter(at(b, cur)) === 0) {
    text.push(cToLower(at(b, cur)));
    i++;
    cur++;
  }
  if (i > 9) return -1;
  const t = new TextDecoder().decode(new Uint8Array(text));
  for (let k = 0; k < codes.length; k++) {
    if (codes[k].name === t) {
      return k;
    }
  }
  return -1;
}

export function setDataline(s: AssemblerState, idx: number, line: string): void {
  if (idx < s.datalines.length) {
    s.datalines[idx] = line;
  }
}

export function putData(s: AssemblerState, v: number): void {
  if (s.dataptr < s.cpu.data.length) {
    s.cpu.dstat[s.dataptr] = wRITTEN;
    s.cpu.data[s.dataptr] = v & 0xff;
  }
  s.dataptr = (s.dataptr + 1) >>> 0;
}

export function directive(s: AssemblerState, pass: number, b: Uint8Array, ptrIn: number): boolean {
  let ptr = ptrIn;
  const numObj = { val: 0 };
  const fwObj = { val: 0n };
  const dbObj = { val: 0 };
  const bb = new Uint8Array(8);
  const line = s.currentLine || cstr(b, 0);

  if (ptr === nilp || at(b, ptr) !== 46) {
    // '.'
    return false;
  }
  let k = 0;
  while (true) {
    if (k >= directives.length) {
      return false;
    }
    if (compare(b, ptr, directives[k]) === 0) {
      k++;
      continue;
    }
    break;
  }
  while (delimiter(at(b, ptr)) === 0) {
    ptr++;
  }

  const DATASIZE = s.DATASIZE >>> 0;
  let zero = true;

  switch (k) {
    case 0: // .space
      if (s.CODEORDATA === segCODE) {
        return false;
      }
      if (!getnum(b, { val: ptr }, numObj)) {
        return false;
      }
      if (numObj.val === 0) {
        return false;
      }
      if (s.CODEORDATA === segDATA) {
        // Quirk de QtMips64: .space avanza el puntero en la primera pasada
        // (para las etiquetas) pero no en la segunda, así que no reserva
        // bytes reales.  Se replica para mantener la paridad.
        if (pass === 1) {
          s.dataptr = (s.dataptr + numObj.val) >>> 0;
          if (s.dataptr > DATASIZE) {
            return false;
          }
        }
      }
      return true;

    case 5: // .ascii
    case 1: {
      // .asciiz
      if (k === 5) {
        zero = false;
      }
      if (s.CODEORDATA === segCODE) {
        return false;
      }
      ptr = eatwhite(b, ptr);
      if (ptr === nilp) {
        return true;
      }
      if (at(b, ptr) !== 34 && at(b, ptr) !== 39) {
        // '"' && '\''
        return true;
      }
      const sc = at(b, ptr);
      ptr++;
      const bytes: number[] = [];
      while (at(b, ptr) !== sc) {
        if (delimiter(at(b, ptr)) === 1) {
          // dENDLINE
          return false;
        }
        let ch = at(b, ptr++);
        if (ch === 92) {
          // '\\'
          if (delimiter(at(b, ptr)) === 1) return false;
          const escaped = at(b, ptr++);
          if (escaped === 110)
            ch = 10; // 'n'
          else if (escaped === 116)
            ch = 9; // 't'
          else if (escaped === 114)
            ch = 13; // 'r'
          else if (escaped === 48)
            ch = 0; // '0'
          else ch = escaped;
        }
        bytes.push(ch);
      }
      if (s.CODEORDATA === segDATA) {
        if (pass === 1) {
          s.dataptr = (s.dataptr + bytes.length + (zero ? 1 : 0)) >>> 0;
          if (s.dataptr > DATASIZE) {
            return false;
          }
        }
        if (pass === 2) {
          setDataline(s, Math.floor(s.dataptr / sTEP), line);
          for (const byte of bytes) putData(s, byte);
          if (zero) putData(s, 0);
        }
      }
      return true;
    }

    case 2: // .align
      if (!getnum(b, { val: ptr }, numObj)) {
        return false;
      }
      if (numObj.val < 2 || numObj.val > 16) {
        return false;
      }
      if (s.CODEORDATA === segCODE) {
        return false;
      }
      if (s.CODEORDATA === segDATA) {
        s.dataptr = alignment(s.dataptr, numObj.val) >>> 0;
        if (pass === 2) {
          setDataline(s, Math.floor(s.dataptr / sTEP), line);
        }
      }
      return true;

    case 3: // .word
    case 12: // .double
    case 10: // .word32
    case 11: // .word16
    case 4: {
      // .byte
      if (s.CODEORDATA === segCODE) {
        return false;
      }
      let step = sTEP;
      switch (k) {
        case 10:
          step = 4;
          break;
        case 11:
          step = 2;
          break;
        case 4:
          step = 1;
          break;
      }
      if (pass === 1) {
        if (s.CODEORDATA === segDATA) {
          while (true) {
            s.dataptr = (s.dataptr + step) >>> 0;
            ptr = skipover(b, ptr, 44); // ','
            if (ptr === nilp) {
              break;
            }
          }
          if (s.dataptr > DATASIZE) {
            return false;
          }
        }
      }
      if (pass === 2) {
        const ptrObj = { val: ptr };
        const get = (): boolean => {
          switch (k) {
            case 3:
              return getfullnum(b, ptrObj, fwObj);
            case 12: {
              // Quirk de QtMips64: un entero negativo en .double se interpreta
              // como uint64 antes de convertirse a double (-2 -> 2^64-2).
              const start = eatwhite(b, ptrObj.val);
              let end = start;
              while (start !== nilp && delimiter(at(b, end)) === 0) end++;
              const text = start === nilp ? '' : cstrN(b, start, end - start);
              if (text.startsWith('-') && !/[.eE]/.test(text)) {
                if (!getfullnum(b, ptrObj, fwObj)) return false;
                dbObj.val = Number(BigInt.asUintN(64, fwObj.val));
                return true;
              }
              return getdouble(b, ptrObj, dbObj);
            }
            case 10:
              return getsym(s.dataTable, b, ptrObj, numObj, s.scope);
            case 11:
              if (!getnum(b, ptrObj, numObj)) return false;
              return inRange(numObj.val, 0xffff);
            default:
              if (!getnum(b, ptrObj, numObj)) return false;
              return inRange(numObj.val, 0xff);
          }
        };

        const store = (): void => {
          switch (k) {
            case 3:
              unpack(fwObj.val, bb);
              for (let i = 0; i < sTEP; i++) {
                putData(s, bb[i]);
              }
              break;
            case 12:
              unpack(u64(dbObj.val), bb);
              for (let i = 0; i < sTEP; i++) {
                putData(s, bb[i]);
              }
              break;
            case 10:
              unpack32(numObj.val, bb);
              for (let i = 0; i < 4; i++) {
                putData(s, bb[i]);
              }
              break;
            case 11:
              unpack16(((numObj.val & 0xffff) << 16) >> 16, bb);
              for (let i = 0; i < 2; i++) {
                putData(s, bb[i]);
              }
              break;
            default:
              putData(s, numObj.val & 0xff);
              break;
          }
        };

        if (!get()) {
          return false;
        }
        if (s.CODEORDATA === segDATA) {
          setDataline(s, Math.floor(s.dataptr / sTEP), line);
          store();
          while (true) {
            const nextPtr = skip(b, ptrObj.val, 44); // ','
            if (nextPtr === nilp) break;
            ptrObj.val = nextPtr;
            if (!get()) {
              return false;
            }
            store();
          }
        }
      }
      return true;
    }

    case 6: // .global
      // Declaración de visibilidad: no cambia la sección.  Los nombres se
      // validan al final de la primera pasada, cuando ya existen los símbolos.
      if (pass === 1) {
        ptr = eatwhite(b, ptr);
        if (ptr === nilp) return false;
        while (ptr !== nilp) {
          const start = ptr;
          while (delimiter(at(b, ptr)) === 0 && at(b, ptr) !== 44) ptr++;
          if (ptr === start) return false;
          s.declaredGlobals.push({
            name: cstrN(b, start, ptr - start),
            line: s.currentLineNumber,
          });
          while (at(b, ptr) === 32 || at(b, ptr) === 9 || at(b, ptr) === 44) ptr++;
          if (delimiter(at(b, ptr)) !== 0) break;
        }
      }
      return true;

    case 7: // .data
      s.CODEORDATA = segDATA;
      s.scope = '';
      if (pass === 1) {
        if (eatwhite(b, ptr) !== nilp) {
          return false;
        }
      }
      return true;

    case 13: // .code
    case 8: // .text
      s.CODEORDATA = segCODE;
      s.scope = '';
      if (pass === 1) {
        if (eatwhite(b, ptr) !== nilp) {
          return false;
        }
      }
      return true;

    case 9: // .org
      if (s.CODEORDATA === segDATA) {
        if (!getnum(b, { val: ptr }, numObj)) {
          return false;
        }
        if (numObj.val < s.dataptr) {
          return false;
        }
        s.dataptr = alignment(numObj.val, sTEP) >>> 0;
        return true;
      }
      if (s.CODEORDATA === segCODE) {
        if (!getnum(b, { val: ptr }, numObj)) {
          return false;
        }
        if (numObj.val < s.codeptr || numObj.val > s.CODESIZE) {
          return false;
        }
        s.codeptr = alignment(numObj.val, 4) >>> 0;
        return true;
      }
      return false;
  }
  return false;
}

export function firstPass(s: AssemblerState, b: Uint8Array): [number, string] {
  let ptr = eatwhite(b, 0);
  if (ptr === nilp) return [0, ''];
  if (delimiter(at(b, ptr)) !== 0) return [0, ''];

  while (true) {
    const l = isSymbol(b, ptr);
    if (l <= 0) break;
    if (s.CODEORDATA === 0) {
      return [1, 'syntax'];
    }
    if (s.CODEORDATA === segCODE || s.CODEORDATA === segDATA) {
      const tab = s.CODEORDATA === segDATA ? s.dataTable : s.codeTable;
      const val = s.CODEORDATA === segDATA ? s.dataptr : s.codeptr;
      if (tab.length >= symTabSize) {
        return [1, 'out_of_memory'];
      }
      const raw = cstrN(b, ptr, l);
      const local = raw.startsWith('.');
      if (!local) s.scope = raw;
      const name = local ? `${s.scope}:${raw}` : raw;
      const sym = new TextEncoder().encode(name);
      const same = (a: Uint8Array, c: Uint8Array): boolean => {
        if (a.length !== c.length) return false;
        for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) return false;
        return true;
      };
      if (
        s.codeTable.some((e) => same(e.symb, sym)) ||
        s.dataTable.some((e) => same(e.symb, sym))
      ) {
        return [1, 'duplicate_symbol'];
      }
      ptr += l;
      tab.push({ symb: sym, value: val });
      ptr++; // skip over ':'
    }
    ptr = eatwhite(b, ptr);
    if (ptr === nilp) return [0, ''];
  }

  if (instructionIndex(b, ptr) >= 0) {
    if (s.CODEORDATA !== segCODE) {
      return [1, 'syntax'];
    }
    s.codeptr = alignment(s.codeptr, 4) >>> 0;
    s.codeptr = (s.codeptr + 4) >>> 0;
    if (s.codeptr > s.CODESIZE) {
      return [1, 'out_of_memory'];
    }
    return [0, ''];
  }

  if (directive(s, 1, b, ptr)) {
    return [0, ''];
  }
  if (at(b, ptr) === 46) {
    // '.'
    return [1, 'bad_directive'];
  }
  return [1, 'bad_instruction'];
}

export function secondPass(s: AssemblerState, b: Uint8Array): [number, string] {
  let w = 0;
  let flags = 0;
  let codeWord = 0;
  const bb = new Uint8Array(4);
  let rs = 0;
  let rt = 0;
  let rd = 0;
  let errCode = 'syntax';
  let errored = true;

  const line = s.currentLine || cstr(b, 0);
  let ptr = eatwhite(b, 0);
  if (ptr === nilp) return [0, ''];

  // Skip over symbols, actualizando el ámbito de las etiquetas locales.
  while (true) {
    const l = isSymbol(b, ptr);
    if (l <= 0) break;
    const raw = cstrN(b, ptr, l);
    if (!raw.startsWith('.')) s.scope = raw;
    while (at(b, ptr) !== 58) {
      // ':'
      ptr++;
    }
    ptr++;
    ptr = eatwhite(b, ptr);
    if (ptr === nilp) break;
  }

  const instruct = instructionIndex(b, ptr);
  if (instruct < 0) {
    if (!directive(s, 2, b, ptr)) {
      if (ptr !== nilp && s.CODEORDATA === segDATA) {
        return [1, 'bad_directive'];
      }
    }
    return [0, ''];
  }

  const start = ptr;
  const op = codes[instruct].opCode >>> 0;
  const sub = codes[instruct].subtype;
  const typ = codes[instruct].typ;
  while (delimiter(at(b, ptr)) === 0) {
    ptr++;
  }
  const fin = ptr;

  const ptrObj = { val: ptr };
  const wObj = { val: 0 };
  const flagsObj = { val: 0 };

  const badReg = (r: number): boolean => {
    if (r < 0) {
      errCode = 'bad_register';
      return true;
    }
    return false;
  };

  const sym = (ok: boolean): boolean => {
    if (!ok) {
      errCode = 'undefined_symbol';
    }
    return ok;
  };

  const comma = (c: number): boolean => {
    const nextPtr = skip(b, ptrObj.val, c);
    if (nextPtr === nilp) return false;
    ptrObj.val = nextPtr;
    if (eatwhite(b, ptrObj.val) === nilp) {
      return false;
    }
    ptrObj.val = eatwhite(b, ptrObj.val);
    return true;
  };

  const endOK = (): boolean => eatwhite(b, ptrObj.val) === nilp;

  const rel = (): void => {
    wObj.val = (wObj.val - (s.codeptr + 4)) >>> 0;
    wObj.val = Math.trunc((wObj.val << 0) / 4) >>> 0;
  };

  switch (sub) {
    case tNOP:
    case tHALT:
      if (!endOK()) break;
      errored = false;
      break;

    case tSTORE:
    case tLOAD:
    case tFSTORE:
    case tFLOAD:
      if (sub === tSTORE || sub === tLOAD) {
        rt = getreg(b, ptrObj);
      } else {
        rt = fgetreg(b, ptrObj);
      }
      if (badReg(rt)) break;
      if (!comma(44)) break; // ','
      if (at(b, ptrObj.val) === 40) {
        // '('
        wObj.val = 0;
      } else if (!sym(getsym(s.dataTable, b, ptrObj, wObj, s.scope))) {
        break;
      }
      if (!comma(40)) break; // '('
      rs = getreg(b, ptrObj);
      if (badReg(rs)) break;
      ptrObj.val = skip(b, ptrObj.val, 41); // ')'
      if (ptrObj.val === nilp) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG2I:
      rt = getreg(b, ptrObj);
      if (badReg(rt) || !comma(44)) break;
      rs = getreg(b, ptrObj);
      if (badReg(rs) || !comma(44)) break;
      if (!sym(getsym(s.dataTable, b, ptrObj, wObj, s.scope))) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG1I:
      rt = getreg(b, ptrObj);
      if (badReg(rt) || !comma(44)) break;
      if (!sym(getsym(s.dataTable, b, ptrObj, wObj, s.scope))) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tJREG:
      rt = getreg(b, ptrObj);
      if (badReg(rt)) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG3:
      rd = getreg(b, ptrObj);
      if (badReg(rd) || !comma(44)) break;
      rs = getreg(b, ptrObj);
      if (badReg(rs) || !comma(44)) break;
      rt = getreg(b, ptrObj);
      if (badReg(rt)) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG3F:
      rd = fgetreg(b, ptrObj);
      if (badReg(rd) || !comma(44)) break;
      rs = fgetreg(b, ptrObj);
      if (badReg(rs) || !comma(44)) break;
      rt = fgetreg(b, ptrObj);
      if (badReg(rt)) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG2F:
      rd = fgetreg(b, ptrObj);
      if (badReg(rd) || !comma(44)) break;
      rs = fgetreg(b, ptrObj);
      if (badReg(rs)) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG2C:
      rs = fgetreg(b, ptrObj);
      if (badReg(rs) || !comma(44)) break;
      rt = fgetreg(b, ptrObj);
      if (badReg(rt)) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREGID:
    case tREGDI:
      rt = getreg(b, ptrObj);
      if (badReg(rt) || !comma(44)) break;
      rd = fgetreg(b, ptrObj);
      if (badReg(rd)) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tREG2S:
      rd = getreg(b, ptrObj);
      if (badReg(rd) || !comma(44)) break;
      rs = getreg(b, ptrObj);
      if (badReg(rs) || !comma(44)) break;
      if (!sym(getsym(s.dataTable, b, ptrObj, flagsObj, s.scope))) break;
      if (!endOK()) break;
      errored = false;
      break;

    case tJUMP:
    case tBC:
      if (!sym(getsym(s.codeTable, b, ptrObj, wObj, s.scope))) break;
      rel();
      if (!endOK()) break;
      errored = false;
      break;

    case tBRANCH:
      rt = getreg(b, ptrObj);
      if (badReg(rt) || !comma(44)) break;
      rs = getreg(b, ptrObj);
      if (badReg(rs) || !comma(44)) break;
      if (!sym(getsym(s.codeTable, b, ptrObj, wObj, s.scope))) break;
      rel();
      if (!endOK()) break;
      errored = false;
      break;

    case tJREGN:
      rt = getreg(b, ptrObj);
      if (badReg(rt) || !comma(44)) break;
      if (!sym(getsym(s.codeTable, b, ptrObj, wObj, s.scope))) break;
      rel();
      if (!endOK()) break;
      errored = false;
      break;

    default:
      errored = false;
      break;
  }

  w = wObj.val;
  flags = flagsObj.val;
  ptr = ptrObj.val;

  const urs = rs >>> 0;
  const urt = rt >>> 0;
  const urd = rd >>> 0;

  if (!errored) {
    switch (typ) {
      case i_TYPE:
        if (inRange(w, 0xffff)) {
          codeWord = (op | (urs << 21) | (urt << 16) | (w & 0xffff)) >>> 0;
        } else {
          errored = true;
        }
        break;
      case r_TYPE:
        if (inRange(flags, 0x1f)) {
          codeWord = (op | (urs << 21) | (urt << 16) | (urd << 11) | (flags << 6)) >>> 0;
        } else {
          errored = true;
        }
        break;
      case j_TYPE:
        if (inRange(w, 0x3ffffff)) {
          codeWord = (op | (w & 0x3ffffff)) >>> 0;
        } else {
          errored = true;
        }
        break;
      case f_TYPE:
        codeWord = (op | (urs << 11) | (urt << 16) | (urd << 6)) >>> 0;
        break;
      case m_TYPE:
        codeWord = (op | (urt << 16) | (urd << 11)) >>> 0;
        break;
      case b_TYPE:
        if (inRange(w, 0xffff)) {
          codeWord = (op | (w & 0xffff)) >>> 0;
        } else {
          errored = true;
        }
        break;
    }
    if (errored) {
      errCode = 'bad_number';
    }
  }

  s.codeptr = alignment(s.codeptr, 4) >>> 0;
  const idx = Math.floor(s.codeptr / 4);
  let ret = 0;
  if (errored) {
    codeWord = 0;
    if (s.codeptr < s.cpu.cstat.length) {
      s.cpu.cstat[s.codeptr] = 4;
    }
    ret = 1;
  }

  if (idx < s.codelines.length) {
    if (ptr === nilp) {
      s.assembly[idx] = '';
      s.mnemonic[idx] = '';
    } else {
      let l = ptr - start;
      if (l > 25) l = 25;
      if (l < 0) l = 0;
      s.assembly[idx] = cstrN(b, start, l);
      l = fin - start;
      if (l > 7) l = 7;
      s.mnemonic[idx] = cstrN(b, start, l).toLowerCase();
    }
    s.codelines[idx] = line;
    s.codelinenumbers[idx] = s.currentLineNumber;
  }

  unpack32(codeWord, bb);
  for (let i = 0; i < 4; i++) {
    if (s.codeptr < s.cpu.code.length) {
      s.cpu.code[s.codeptr] = bb[i];
    }
    s.codeptr = (s.codeptr + 1) >>> 0;
  }

  if (ret !== 0) {
    return [ret, errCode];
  }
  return [0, ''];
}

export function openit(s: AssemblerState, srcText: string): [number, AsmError[]] {
  const src = textMode(srcText);
  const errs: AsmError[] = [];
  let errors = 0;
  s.CODEORDATA = 0;
  s.codeptr = 0;
  s.dataptr = 0;
  s.codeTable = [];
  s.dataTable = [];

  const srcLine = (l: Uint8Array): string => {
    let t = new TextDecoder().decode(l);
    const nullIdx = t.indexOf('\0');
    if (nullIdx >= 0) {
      t = t.substring(0, nullIdx);
    }
    return t.replace(/\n+$/, '');
  };

  const pos = { val: 0 };
  s.scope = '';
  for (let lineptr = 1; ; lineptr++) {
    const [l, got] = mygets(src, pos, maxLine);
    if (got === 1 || l === null) {
      break;
    }
    let code = '';
    if (got === -1) {
      // something got chopped
      errors++;
      code = 'syntax';
    }
    const b = new Uint8Array(l.length + 1);
    b.set(l);
    b[l.length] = 0;

    s.currentLineNumber = lineptr;
    const [e, c] = firstPass(s, b);
    errors += e;
    if (code === '') {
      code = c;
    }
    if (errors !== 0) {
      errs.push({ line: lineptr, code, text: srcLine(l) });
      break;
    }
    s.dataptr = alignment(s.dataptr, sTEP) >>> 0;
  }

  const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  };
  for (const { name, line } of s.declaredGlobals) {
    const bytes = new TextEncoder().encode(name);
    const found =
      s.codeTable.some((e) => sameBytes(e.symb, bytes)) ||
      s.dataTable.some((e) => sameBytes(e.symb, bytes));
    if (!found) {
      errors++;
      errs.push({ line, code: 'undefined_symbol', text: name });
      break;
    }
  }

  s.CODEORDATA = 0;
  s.codeptr = 0;
  s.dataptr = 0;
  if (errors !== 0) {
    return [2, errs];
  }

  errors = 0;
  pos.val = 0;
  s.scope = '';
  for (let lineptr = 1; ; lineptr++) {
    const [preRaw, got] = mygets(src, pos, maxLine);
    if (got === 1 || preRaw === null) {
      break;
    }
    let pre = preRaw;
    let n = pre.length;
    for (let i = 0; i < pre.length; i++) {
      if (pre[i] === 0) {
        n = i;
        break;
      }
    }
    if (n > 0) {
      pre = pre.subarray(0, n - 1);
    } else {
      pre = pre.subarray(0, 0);
    }

    // replace tabs with 2 spaces, pad with spaces to maxLine
    const lbArr: number[] = [];
    for (let i = 0; i < pre.length; i++) {
      if (pre[i] === 9) {
        // '\t'
        lbArr.push(32, 32);
      } else {
        lbArr.push(pre[i]);
      }
    }
    lbArr.push(32);
    while (lbArr.length < maxLine) {
      lbArr.push(32);
    }
    const lb = new Uint8Array(maxLine + 1);
    lb.set(lbArr.slice(0, maxLine));
    lb[maxLine] = 0;

    s.currentLineNumber = lineptr;
    s.currentLine = new TextDecoder().decode(pre);
    const [e, c] = secondPass(s, lb);
    if (e !== 0) {
      errs.push({ line: lineptr, code: c, text: new TextDecoder().decode(pre) });
    }
    errors += e;
    s.dataptr = alignment(s.dataptr, sTEP) >>> 0;
  }

  if (errors !== 0) {
    return [3, errs];
  }
  return [0, []];
}
