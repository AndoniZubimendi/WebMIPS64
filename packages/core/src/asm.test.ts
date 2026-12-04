// Copyright 2026 tk-winmips64 contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from 'vitest';
import { createAssemblerState, openit } from './asm';
import { pack, pack32 } from './memory';
import { createInstruction, tREG3X } from './types';
import { codes, parseInstruction } from './utils';

function mustLoad(src: string, codeBits = 10, dataBits = 10) {
  const codesize = 1 << codeBits;
  const datasize = 1 << dataBits;
  const s = createAssemblerState(codesize, datasize);
  const [ret, errs] = openit(s, src);
  if (ret !== 0 || errs.length > 0) {
    throw new Error(`assembly failed (ret=${ret}): ${JSON.stringify(errs)}`);
  }
  return s;
}

function word(s: ReturnType<typeof createAssemblerState>, addr: number): number {
  return pack32(s.cpu.code, addr);
}

function dword(s: ReturnType<typeof createAssemblerState>, addr: number): bigint {
  return pack(s.cpu.data, addr);
}

describe('assembler', () => {
  it('guarda la línea fuente de cada instrucción', () => {
    const s = mustLoad(`.text
    daddi r1, r0, 1
    halt
`);
    expect(s.codelinenumbers[0]).toBe(2);
    expect(s.codelinenumbers[1]).toBe(3);
  });

  it('correctly encodes all MIPS64 instructions', () => {
    const cases: Array<[string, number]> = [
      ['daddi r1,r2,5', 0x60410005],
      ['daddi r1,r2,-1', 0x6041ffff],
      ['daddui r3,r4,0xffff', 0x6483ffff],
      ['andi r1,r2,0x0f', 0x3041000f],
      ['ori r1,r2,1', 0x34410001],
      ['xori r1,r2,1', 0x38410001],
      ['slti r1,r2,1', 0x28410001],
      ['sltiu r1,r2,1', 0x2c410001],
      ['lui r1,0x1234', 0x3c011234],
      ['ld r1,8(r2)', 0xdc410008],
      ['sd r1,-8(r2)', 0xfc41fff8],
      ['lb r1,0(r2)', 0x80410000],
      ['lbu r1,0(r2)', 0x90410000],
      ['sb r1,0(r2)', 0xa0410000],
      ['lh r1,0(r2)', 0x84410000],
      ['lhu r1,0(r2)', 0x94410000],
      ['sh r1,0(r2)', 0xa4410000],
      ['lw r1,0(r2)', 0x8c410000],
      ['lwu r1,0(r2)', 0x9c410000],
      ['sw r1,0(r2)', 0xac410000],
      ['l.d f1,16(r2)', 0xd4410010],
      ['s.d f1,16(r2)', 0xf4410010],
      ['ld r1,(r2)', 0xdc410000],
      ['halt', 0x04000000],
      ['nop', 0x00000000],
      ['dadd r3,r1,r2', 0x0022182c],
      ['daddu r3,r1,r2', 0x0022182d],
      ['dsub r3,r1,r2', 0x0022182e],
      ['dsubu r3,r1,r2', 0x0022182f],
      ['and r3,r1,r2', 0x00221824],
      ['or r3,r1,r2', 0x00221825],
      ['xor r3,r1,r2', 0x00221826],
      ['slt r3,r1,r2', 0x0022182a],
      ['sltu r3,r1,r2', 0x0022182b],
      ['dsllv r3,r1,r2', 0x00221814],
      ['dsrlv r3,r1,r2', 0x00221816],
      ['dsrav r3,r1,r2', 0x00221817],
      ['movz r3,r1,r2', 0x0022180a],
      ['movn r3,r1,r2', 0x0022180b],
      ['dmul r3,r1,r2', 0x0022181c],
      ['dmulu r3,r1,r2', 0x0022181d],
      ['ddiv r3,r1,r2', 0x0022181e],
      ['ddivu r3,r1,r2', 0x0022181f],
      ['dsll r1,r2,3', 0x004008f8],
      ['dsrl r1,r2,3', 0x004008fa],
      ['dsra r1,r2,3', 0x004008fb],
      ['jr r31', 0x001f0008],
      ['jalr r5', 0x00050009],
      ['add.d f1,f2,f3', 0x46231040],
      ['sub.d f1,f2,f3', 0x46231041],
      ['mul.d f1,f2,f3', 0x46231042],
      ['div.d f1,f2,f3', 0x46231043],
      ['mov.d f1,f2', 0x46201046],
      ['cvt.d.l f1,f2', 0x46201061],
      ['cvt.l.d f1,f2', 0x46201065],
      ['c.lt.d f1,f2', 0x4622083c],
      ['c.le.d f1,f2', 0x4622083e],
      ['c.eq.d f1,f2', 0x46220832],
      ['mtc1 r1,f2', 0x44811000],
      ['mfc1 r1,f2', 0x44011000],
      ['DADDI $t0,$zero,1', 0x60080001],
      ['daddi $s7,$sp,1', 0x63b70001],
      ['daddi $t8,$ra,1', 0x63f80001],
      ['daddi $a3,$v1,1', 0x60670001],
      ['daddi $k1,$gp,1', 0x639b0001],
    ];

    for (const [line, want] of cases) {
      const s = mustLoad(`.text\n ${line}\n`);
      const got = word(s, 0);
      expect(got, `Encoding for ${line}`).toBe(want);
    }
  });

  it('round-trips all opcode table entries to their subtypes', () => {
    for (const c of codes) {
      const ins = createInstruction();
      let want = c.subtype;
      if (c.name.startsWith('dmul') || c.name.startsWith('ddiv')) {
        want = tREG3X;
      }
      const got = parseInstruction(c.opCode, ins);
      expect(got, `Opcode ${c.name}`).toBe(want);
    }
  });

  it('calculates branch offsets correctly', () => {
    const s = mustLoad(`
	.text
start:	j fwd          ; 0
	beq r1,r2,fwd  ; 4
	bnez r3,start  ; 8
	bc1t fwd       ; c
	bc1f start     ; 10
	jal start      ; 14
fwd:	halt           ; 18
`);
    const want = [0x08000005, 0x10410004, 0x1c03fffd, 0x45010002, 0x4500fffb, 0x0ffffffa];
    for (let i = 0; i < want.length; i++) {
      expect(word(s, 4 * i)).toBe(want[i]);
    }
  });

  it('processes all assembler directives', () => {
    const s = mustLoad(`
	.data
a:	.word 1, -1
b:	.byte 1, 2, 255
c:	.word16 0x1234, -2
d:	.word32 a, b+4
e:	.double 1.5
f:	.asciiz "ab\\n"
g:	.ascii "xy"
	.space 16
h:	.align 8
	.word 0x10
	.org 0x100
i:	.word 7
	.text
	halt
`);
    const checks: Array<[number, bigint]> = [
      [0, 1n],
      [8, 0xffffffffffffffffn],
      [16, 0xff0201n],
      [24, 0xfffe1234n],
      [32, 0x0000001400000000n],
      [40, 0x3ff8000000000000n],
      [48, 0x000a6261n],
      [56, 0x7978n],
      [0x100, 7n],
    ];

    for (const [addr, want] of checks) {
      expect(dword(s, addr), `data at 0x${addr.toString(16)}`).toBe(want);
    }

    const syms: Record<string, number> = {};
    for (const sy of s.dataTable) {
      syms[new TextDecoder().decode(sy.symb)] = sy.value;
    }
    const expectedSyms: Record<string, number> = {
      a: 0,
      b: 16,
      c: 24,
      d: 32,
      e: 40,
      f: 48,
      g: 56,
      h: 80,
      i: 0x100,
    };
    for (const [name, addr] of Object.entries(expectedSyms)) {
      expect(syms[name], `symbol ${name}`).toBe(addr);
    }
    // QtMips64 conserva la línea fuente original, sin padding.
    expect(s.datalines[0]).toContain('a:');
  });

  it('replicates .asciiz escape sizing quirk', () => {
    const s = mustLoad('.data\nx: .asciiz "\\hello"\ny: .word 1\n.text\nhalt\n');
    expect(s.dataTable[1].value).toBe(8);
  });

  it('diagnoses syntax and semantic assembly errors correctly', () => {
    const cases: Array<{ src: string; line: number; code: string }> = [
      { src: '.text\n daddi r1,r0,70000\n', line: 2, code: 'bad_number' },
      { src: '.text\n daddi r1,r0,nosuch\n', line: 2, code: 'undefined_symbol' },
      { src: '.text\n daddi r32,r0,1\n', line: 2, code: 'bad_register' },
      { src: '.text\n dadd r1,r2\n', line: 2, code: 'syntax' },
      { src: '.text\n j nowhere\n', line: 2, code: 'undefined_symbol' },
      { src: '.text\n bogus r1\n', line: 2, code: 'bad_instruction' },
      { src: '.data\n .bogus 1\n', line: 2, code: 'bad_directive' },
      { src: 'x: .word 1\n', line: 1, code: 'syntax' }, // label before any segment
      { src: '.data\n daddi r1,r0,1\n', line: 2, code: 'syntax' }, // instruction in data
      { src: '.text\n .word 1\n', line: 2, code: 'bad_directive' }, // data directive in code
      { src: '.data\n.byte 256\n', line: 2, code: 'bad_directive' }, // pass 2 range check
      { src: `.text\n halt\n${' nop\n'.repeat(300)}`, line: 258, code: 'out_of_memory' },
    ];

    for (const c of cases) {
      const s = createAssemblerState(1024, 1024);
      const [ret, errs] = openit(s, c.src);
      expect(ret, `Expected error return code for ${c.src}`).not.toBe(0);
      expect(errs.length, `Expected error list for ${c.src}`).toBeGreaterThan(0);
      expect(errs[0].line, `Line for ${c.src}`).toBe(c.line);
      expect(errs[0].code, `Code for ${c.src}`).toBe(c.code);
    }
  });
});
