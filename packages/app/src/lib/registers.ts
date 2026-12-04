import type { ProgramView, SnapshotView } from '@webmips64/core/view';

const INT_ALIASES: Record<string, number> = {
  zero: 0,
  at: 1,
  v0: 2,
  v1: 3,
  a0: 4,
  a1: 5,
  a2: 6,
  a3: 7,
  t0: 8,
  t1: 9,
  t2: 10,
  t3: 11,
  t4: 12,
  t5: 13,
  t6: 14,
  t7: 15,
  s0: 16,
  s1: 17,
  s2: 18,
  s3: 19,
  s4: 20,
  s5: 21,
  s6: 22,
  s7: 23,
  t8: 24,
  t9: 25,
  k0: 26,
  k1: 27,
  gp: 28,
  sp: 29,
  fp: 30,
  ra: 31,
};

const INT_REGISTER = /\$?(?:r(\d+)|(zero|at|v[01]|a[0-3]|t[0-9]|s[0-7]|k[01]|gp|sp|fp|ra))\b/gi;
const INT_NUMBER = /\$(\d+)\b/g;
const FP_REGISTER = /\bf(\d+)\b/gi;

export interface UsedRegisters {
  int: Set<number>;
  fp: Set<number>;
}

function stripCommentsAndStrings(line: string): string {
  let out = '';
  let quoted = false;
  for (const char of line) {
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (!quoted && char === ';') break;
    if (!quoted) out += char;
  }
  return out;
}

function addIntegerRegisters(text: string, used: Set<number>): void {
  for (const match of text.matchAll(INT_REGISTER)) {
    const number = match[1];
    const alias = match[2]?.toLowerCase();
    if (number !== undefined) {
      const index = Number(number);
      if (index >= 0 && index < 32) used.add(index);
    } else if (alias !== undefined) {
      const index = INT_ALIASES[alias];
      if (index !== undefined) used.add(index);
    }
  }
  for (const match of text.matchAll(INT_NUMBER)) {
    const index = Number(match[1]);
    if (index >= 0 && index < 32) used.add(index);
  }
}

function nonZero(value: string | undefined): boolean {
  return value !== undefined && value !== '' && BigInt(`0x${value}`) !== 0n;
}

export function collectUsedRegisters(
  program: ProgramView | null,
  snapshot: SnapshotView | null,
): UsedRegisters {
  const used: UsedRegisters = { int: new Set([0]), fp: new Set() };

  for (const line of program?.code ?? []) {
    if (!line.text) continue;
    const text = stripCommentsAndStrings(line.text);
    addIntegerRegisters(text, used.int);
    for (const match of text.matchAll(FP_REGISTER)) {
      const index = Number(match[1]);
      if (index >= 0 && index < 32) used.fp.add(index);
    }
  }

  for (const [index, reg] of (snapshot?.regs ?? []).entries()) {
    if (nonZero(reg.value)) used.int.add(index);
  }
  for (const [index, reg] of (snapshot?.fregs ?? []).entries()) {
    if (nonZero(reg.bits)) used.fp.add(index);
  }

  return used;
}
