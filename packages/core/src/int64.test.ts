// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from 'vitest';
import {
  add64,
  asInt64,
  asUint64,
  cAtof,
  cAtoi64,
  cStrtod,
  cStrtoul32,
  cvtLD,
  div64s,
  div64u,
  f64,
  formatCf,
  MAX_INT64,
  MIN_INT64,
  MIN_INT64_U,
  mul64,
  sll64,
  sra64,
  srl64,
  strtoint64,
  sub64,
  toHex32,
  toHex64,
  u64,
} from './int64';

describe('int64 arithmetic & bitwise', () => {
  it('handles 64-bit wrapping addition and subtraction', () => {
    expect(asUint64(-1)).toBe(0xffffffffffffffffn);
    expect(asInt64(0xffffffffffffffffn)).toBe(-1n);
    expect(add64(0xffffffffffffffffn, 1n)).toBe(0n);
    expect(sub64(0n, 1n)).toBe(0xffffffffffffffffn);
    expect(mul64(0x100000000n, 0x100000000n)).toBe(0n);
    expect(add64(MAX_INT64, 1n)).toBe(MIN_INT64_U);
  });

  it('handles signed and unsigned division including edge cases', () => {
    expect(div64s(10n, 2n)).toBe(5n);
    expect(div64s(-10n, 2n)).toBe(0xfffffffffffffffbn); // -5 as uint64
    expect(div64s(MIN_INT64, -1n)).toBe(MIN_INT64_U); // minInt64 / -1 quirk (matches the original C++ behaviour)
    expect(div64s(10n, 0n)).toBe(0n);
    expect(div64u(10n, 0n)).toBe(0n);
    expect(div64u(0xffffffffffffffffn, 2n)).toBe(0x7fffffffffffffffn);
  });

  it('handles 64-bit shifts', () => {
    expect(sll64(1n, 63)).toBe(0x8000000000000000n);
    expect(sll64(1n, 64)).toBe(1n); // masked with 63
    expect(srl64(0x8000000000000000n, 1)).toBe(0x4000000000000000n);
    expect(sra64(0x8000000000000000n, 1)).toBe(0xc000000000000000n);
  });

  it('converts between BigInt and hex strings', () => {
    expect(toHex64(0x1234abcdn)).toBe('000000001234abcd');
    expect(toHex32(0x1234abcd)).toBe('1234abcd');
  });

  it('casts between float64 and uint64 bits correctly', () => {
    expect(f64(0n)).toBe(0);
    expect(u64(0)).toBe(0n);
    expect(f64(0x3ff0000000000000n)).toBe(1.0);
    expect(u64(1.0)).toBe(0x3ff0000000000000n);
  });

  it('replicates cvt.l.d x86 behavior', () => {
    expect(cvtLD(NaN)).toBe(MIN_INT64);
    expect(cvtLD(1e300)).toBe(MIN_INT64);
    expect(cvtLD(-1e300)).toBe(MIN_INT64);
    expect(cvtLD(-3.9)).toBe(-3n);
    expect(cvtLD(42.7)).toBe(42n);
  });

  it('replicates formatCf CRT output', () => {
    expect(formatCf(f64(0xfff8000000000000n))).toBe('-nan(ind)');
    expect(formatCf(-Infinity)).toBe('-inf');
    expect(formatCf(Infinity)).toBe('inf');
    expect(formatCf(1.0 / 3)).toBe('0.333333');
  });

  it('replicates cAtoi64 saturation', () => {
    expect(cAtoi64('12345')).toBe(12345n);
    expect(cAtoi64('-12345')).toBe(-12345n);
    expect(cAtoi64('99999999999999999999999')).toBe(MAX_INT64);
    expect(cAtoi64('-99999999999999999999999')).toBe(MIN_INT64);
  });

  it('replicates cStrtoul32 32-bit saturation', () => {
    const enc = (s: string) => new TextEncoder().encode(`${s}\0`);
    expect(cStrtoul32(enc('100'), 0)).toBe(100);
    expect(cStrtoul32(enc('0x10'), 0)).toBe(16);
    expect(cStrtoul32(enc('0xFFFFFFFF'), 0)).toBe(0xffffffff);
    expect(cStrtoul32(enc('99999999999'), 0)).toBe(0xffffffff);
    expect(cStrtoul32(enc('-1'), 0)).toBe(0xffffffff);
  });

  it('replicates strtoint64', () => {
    const enc = (s: string) => new TextEncoder().encode(`${s}\0`);
    expect(strtoint64(enc('1234567890123456789'), 0)).toBe(1234567890123456789n);
    expect(strtoint64(enc('0x123456789ABCDEF0'), 0)).toBe(0x123456789abcdef0n);
    expect(strtoint64(enc('-1'), 0)).toBe(0xffffffffffffffffn);
  });

  it('replicates cAtof and cStrtod', () => {
    const enc = (s: string) => new TextEncoder().encode(`${s}\0`);
    const [v, consumed] = cStrtod(enc('3.14159'), 0);
    expect(v).toBeCloseTo(3.14159);
    expect(consumed).toBe(7);
    expect(cAtof('3.14159')).toBeCloseTo(3.14159);
    expect(cAtof('1e3')).toBe(1000);
    expect(cAtof('inf')).toBe(Infinity);
    expect(cAtof('-inf')).toBe(-Infinity);
  });
});
