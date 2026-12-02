// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0
//
// 64-bit integer, bitwise, and IEEE-754 conversion utilities.

export const MIN_INT64 = -0x8000000000000000n;
export const MAX_INT64 = 0x7fffffffffffffffn;
export const MIN_INT64_U = 0x8000000000000000n;
export const MAX_UINT64 = 0xffffffffffffffffn;

export function asUint64(n: bigint | number): bigint {
  return BigInt.asUintN(64, BigInt(n));
}

export function asInt64(n: bigint | number): bigint {
  return BigInt.asIntN(64, BigInt(n));
}

const f64Buf = new ArrayBuffer(8);
const f64View = new DataView(f64Buf);

export function f64(u: bigint): number {
  f64View.setBigUint64(0, BigInt.asUintN(64, u), true);
  return f64View.getFloat64(0, true);
}

export function u64(f: number): bigint {
  f64View.setFloat64(0, f, true);
  return f64View.getBigUint64(0, true);
}

/**
 * Emulates (__int64)double as compiled for x86/x64 (cvttsd2si):
 * NaN and out-of-range values give 0x8000000000000000 (-9223372036854775808).
 */
export function cvtLD(d: number): bigint {
  // biome-ignore lint/correctness/noPrecisionLoss: el límite es 2^63; JS redondea el literal pero el chequeo replica cvttsd2si.
  if (Number.isNaN(d) || d >= 9223372036854775808.0 || d < -9223372036854775808.0) {
    return MIN_INT64;
  }
  return BigInt(Math.trunc(d));
}

/**
 * formatCf formats like printf("%lf") in the MSVC Universal CRT
 * (which spells non-finite values "inf", "-inf", "nan", "-nan(ind)", "nan(snan)").
 */
export function formatCf(d: number): string {
  if (Number.isNaN(d)) {
    const u = u64(d);
    const neg = u >> 63n !== 0n;
    const quiet = ((u >> 51n) & 1n) !== 0n;
    const sign = neg ? '-' : '';
    if (u === 0xfff8000000000000n) {
      return '-nan(ind)';
    }
    if (quiet) {
      return `${sign}nan`;
    }
    return `${sign}nan(snan)`;
  }
  if (!Number.isFinite(d)) {
    return d > 0 ? 'inf' : '-inf';
  }
  return d.toFixed(6);
}

export function add64(a: bigint, b: bigint): bigint {
  return BigInt.asUintN(64, a + b);
}

export function sub64(a: bigint, b: bigint): bigint {
  return BigInt.asUintN(64, a - b);
}

export function mul64(a: bigint, b: bigint): bigint {
  return BigInt.asUintN(64, a * b);
}

export function div64s(a: bigint, b: bigint): bigint {
  const sa = BigInt.asIntN(64, a);
  const sb = BigInt.asIntN(64, b);
  if (sb === 0n) return 0n;
  if (sa === MIN_INT64 && sb === -1n) {
    return MIN_INT64_U;
  }
  return BigInt.asUintN(64, sa / sb);
}

export function div64u(a: bigint, b: bigint): bigint {
  const ua = BigInt.asUintN(64, a);
  const ub = BigInt.asUintN(64, b);
  if (ub === 0n) return 0n;
  return BigInt.asUintN(64, ua / ub);
}

export function sll64(a: bigint, shift: number | bigint): bigint {
  const s = BigInt(Number(shift) & 63);
  return BigInt.asUintN(64, a << s);
}

export function srl64(a: bigint, shift: number | bigint): bigint {
  const s = BigInt(Number(shift) & 63);
  const ua = BigInt.asUintN(64, a);
  return ua >> s;
}

export function sra64(a: bigint, shift: number | bigint): bigint {
  const s = BigInt(Number(shift) & 63);
  const sa = BigInt.asIntN(64, a);
  return BigInt.asUintN(64, sa >> s);
}

export function toHex64(n: bigint): string {
  return BigInt.asUintN(64, n).toString(16).padStart(16, '0');
}

export function toHex32(n: number): string {
  return (n >>> 0).toString(16).padStart(8, '0');
}

function cIsDigit(c: number): boolean {
  return c >= 48 && c <= 57; // '0'..'9'
}

function cIsAlpha(c: number): boolean {
  return (c >= 97 && c <= 122) || (c >= 65 && c <= 90);
}

function cIsAlnum(c: number): boolean {
  return cIsDigit(c) || cIsAlpha(c);
}

function cIsSpace(c: number): boolean {
  return c === 32 || (c >= 9 && c <= 13);
}

function cToLower(c: number): number {
  if (c >= 65 && c <= 90) return c + 32;
  return c;
}

function digitVal(c: number): number {
  if (c >= 48 && c <= 57) return c - 48;
  if (c >= 97 && c <= 122) return c - 97 + 10;
  if (c >= 65 && c <= 90) return c - 65 + 10;
  return 99;
}

function at(b: Uint8Array, p: number): number {
  if (p < 0 || p >= b.length) return 0;
  return b[p];
}

/**
 * cAtoi64 emulates _atoi64 / atoll (saturating to MinInt64 / MaxInt64).
 */
export function cAtoi64(s: string): bigint {
  let i = 0;
  while (
    i < s.length &&
    (s.charCodeAt(i) === 32 || (s.charCodeAt(i) >= 9 && s.charCodeAt(i) <= 13))
  ) {
    i++;
  }
  let neg = false;
  if (i < s.length && (s[i] === '-' || s[i] === '+')) {
    neg = s[i] === '-';
    i++;
  }
  let n = 0n;
  let over = false;
  const limit = 1n << 63n;
  while (i < s.length && cIsDigit(s.charCodeAt(i))) {
    n = n * 10n + BigInt(s.charCodeAt(i) - 48);
    if (n > limit) {
      over = true;
      n = limit;
    }
    i++;
  }
  if (neg) {
    if (over || n >= limit) {
      return MIN_INT64;
    }
    return -n;
  }
  if (over || n >= limit) {
    return MAX_INT64;
  }
  return n;
}

/**
 * cStrtod emulates C strtod (decimal, hex, inf, nan). Returns [value, bytesConsumed].
 */
export function cStrtod(b: Uint8Array, p: number): [number, number] {
  const start = p;
  while (cIsSpace(at(b, p))) {
    p++;
  }
  let neg = false;
  if (at(b, p) === 45 || at(b, p) === 43) {
    // '-' or '+'
    neg = at(b, p) === 45;
    p++;
  }
  const sign = (v: number) => (neg ? -v : v);

  const lowerMatch = (q: number, s: string): boolean => {
    for (let i = 0; i < s.length; i++) {
      if (cToLower(at(b, q + i)) !== s.charCodeAt(i)) {
        return false;
      }
    }
    return true;
  };

  if (lowerMatch(p, 'inf')) {
    let q = p + 3;
    if (lowerMatch(q, 'inity')) {
      q += 5;
    }
    return [sign(Infinity), q - start];
  }

  if (lowerMatch(p, 'nan')) {
    let q = p + 3;
    if (at(b, q) === 40) {
      // '('
      let r = q + 1;
      while (cIsAlnum(at(b, r)) || at(b, r) === 95) {
        // '_'
        r++;
      }
      if (at(b, r) === 41) {
        // ')'
        q = r + 1;
      }
    }
    return [sign(NaN), q - start];
  }

  if (at(b, p) === 48 && (at(b, p + 1) === 120 || at(b, p + 1) === 88)) {
    // '0x' or '0X'
    let q = p + 2;
    let mant = '';
    let nd = 0;
    while (digitVal(at(b, q)) < 16) {
      mant += String.fromCharCode(at(b, q));
      q++;
      nd++;
    }
    if (at(b, q) === 46) {
      // '.'
      mant += '.';
      q++;
      while (digitVal(at(b, q)) < 16) {
        mant += String.fromCharCode(at(b, q));
        q++;
        nd++;
      }
    }
    if (nd > 0) {
      let exp = 'p0';
      if (at(b, q) === 112 || at(b, q) === 80) {
        // 'p' or 'P'
        let r = q + 1;
        if (at(b, r) === 45 || at(b, r) === 43) {
          r++;
        }
        if (cIsDigit(at(b, r))) {
          while (cIsDigit(at(b, r))) {
            r++;
          }
          exp = `p${new TextDecoder().decode(b.subarray(q + 1, r))}`;
          q = r;
        }
      }
      // Parse hex float: mantissa * 2^exp
      const parts = mant.split('.');
      const intPart = parts[0] ? parseInt(parts[0], 16) : 0;
      let fracPart = 0;
      if (parts.length > 1 && parts[1]) {
        for (let i = 0; i < parts[1].length; i++) {
          fracPart += parseInt(parts[1][i], 16) / 16 ** (i + 1);
        }
      }
      const expVal = parseInt(exp.slice(1), 10);
      const v = (intPart + fracPart) * 2 ** expVal;
      return [sign(v), q - start];
    }
    // "0x" without digits: parse the "0"
    return [sign(0), p + 1 - start];
  }

  let q = p;
  let nd = 0;
  while (cIsDigit(at(b, q))) {
    q++;
    nd++;
  }
  if (at(b, q) === 46) {
    // '.'
    q++;
    while (cIsDigit(at(b, q))) {
      q++;
      nd++;
    }
  }
  if (nd === 0) {
    return [0, 0];
  }
  if (at(b, q) === 101 || at(b, q) === 69) {
    // 'e' or 'E'
    let r = q + 1;
    if (at(b, r) === 45 || at(b, r) === 43) {
      r++;
    }
    if (cIsDigit(at(b, r))) {
      while (cIsDigit(at(b, r))) {
        r++;
      }
      q = r;
    }
  }
  const s = new TextDecoder().decode(b.subarray(p, q));
  const v = parseFloat(s);
  return [sign(v), q - start];
}

export function cAtof(s: string): number {
  const b = new TextEncoder().encode(`${s}\0`);
  const [v] = cStrtod(b, 0);
  return v;
}

/**
 * cStrtoul32 emulates strtoul(ptr, &end, 0) with a 32-bit unsigned long
 * (Windows CRT): saturates to 0xFFFFFFFF on overflow, negates for '-'.
 */
export function cStrtoul32(b: Uint8Array, p: number, endOut?: { end: number }): number {
  const start = p;
  while (cIsSpace(at(b, p))) {
    p++;
  }
  let neg = false;
  if (at(b, p) === 45 || at(b, p) === 43) {
    // '-' or '+'
    neg = at(b, p) === 45;
    p++;
  }
  let base = 10;
  if (at(b, p) === 48) {
    // '0'
    if ((at(b, p + 1) === 120 || at(b, p + 1) === 88) && digitVal(at(b, p + 2)) < 16) {
      base = 16;
      p += 2;
    } else {
      base = 8;
    }
  }
  let n = 0n;
  let any = false;
  let over = false;
  while (true) {
    const d = digitVal(at(b, p));
    if (d >= base) {
      break;
    }
    any = true;
    n = n * BigInt(base) + BigInt(d);
    if (n > 0xffffffffn) {
      over = true;
      n = 0xffffffffn;
    }
    p++;
  }
  if (!any) {
    if (endOut) endOut.end = start;
    return 0;
  }
  if (endOut) endOut.end = p;
  if (over) {
    return 0xffffffff;
  }
  let r = Number(n);
  if (neg) {
    r = -r >>> 0;
  }
  return r >>> 0;
}

/**
 * strtoint64 parses a 64-bit integer from a byte buffer.
 */
export function strtoint64(b: Uint8Array, p: number, endOut?: { end: number }, base0 = 0): bigint {
  let n = 0n;
  let s = 0;
  let base = 10n;
  while (at(b, p) === 32 || at(b, p) === 9) {
    p++;
  }
  if (at(b, p) === 45) {
    // '-'
    s = 1;
    p++;
  } else if (at(b, p) === 43) {
    // '+'
    p++;
  }
  while (at(b, p) === 32 || at(b, p) === 9) {
    p++;
  }
  if (base0 > 0) {
    base = BigInt(base0);
  } else if (at(b, p) === 48) {
    // '0'
    p++;
    if (at(b, p) === 120 || at(b, p) === 88) {
      // 'x' or 'X'
      base = 16n;
      p++;
    } else {
      base = 8n;
    }
  }
  while (true) {
    const ch = at(b, p);
    if (base === 8n) {
      if (ch < 48 || ch > 55) break;
      n = n * base + BigInt(ch - 48);
    } else if (base === 10n) {
      if (ch < 48 || ch > 57) break;
      n = n * base + BigInt(ch - 48);
    } else if (base === 16n) {
      if ((ch < 48 || ch > 57) && (ch < 65 || ch > 70) && (ch < 97 || ch > 102)) {
        break;
      }
      if (ch >= 48 && ch <= 57) {
        n = n * base + BigInt(ch - 48);
      } else if (ch >= 65 && ch <= 70) {
        n = n * base + 10n + BigInt(ch - 65);
      } else if (ch >= 97 && ch <= 102) {
        n = n * base + 10n + BigInt(ch - 97);
      }
    }
    p++;
  }
  if (endOut) {
    endOut.end = p;
  }
  n = BigInt.asUintN(64, n);
  if (s === 1) {
    return BigInt.asUintN(64, -n);
  }
  return n;
}
