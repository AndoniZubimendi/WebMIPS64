import { describe, expect, it } from 'vitest';
import {
  buildShareUrl,
  decodeProgramFromHash,
  encodeProgramToHash,
  suggestedFileName,
} from './programFiles';

const SOURCE = `.text
    daddi r1, r0, 7 ; prueba con ñ y acentos
    halt
`;

describe('programFiles', () => {
  it('hace round-trip UTF-8 por el hash', () => {
    const hash = encodeProgramToHash(SOURCE);
    expect(hash.startsWith('#p=')).toBe(true);
    expect(decodeProgramFromHash(hash)).toBe(SOURCE);
    expect(decodeProgramFromHash(hash.slice(1))).toBe(SOURCE);
  });

  it('comprime el programa antes de pasarlo al hash', () => {
    const source = `.text\n${'; relleno\n'.repeat(2000)}    halt\n`;
    const hash = encodeProgramToHash(source);
    expect(hash.length).toBeLessThan(source.length / 2);
    expect(decodeProgramFromHash(hash)).toBe(source);
  });

  it('devuelve null para hashes ausentes o inválidos', () => {
    expect(decodeProgramFromHash('')).toBeNull();
    expect(decodeProgramFromHash('#otro=1')).toBeNull();
    expect(decodeProgramFromHash('#p=%%%')).toBeNull();
  });

  it('construye una URL de compartir preservando origen y path', () => {
    const url = buildShareUrl(SOURCE, 'https://example.com/WebMIPS64/#viejo');
    expect(url.startsWith('https://example.com/WebMIPS64/#p=')).toBe(true);
    expect(decodeProgramFromHash(new URL(url).hash)).toBe(SOURCE);
  });

  it('sugiere nombres .s o .asm', () => {
    expect(suggestedFileName(null)).toBe('programa.s');
    expect(suggestedFileName('  ')).toBe('programa.s');
    expect(suggestedFileName('foo')).toBe('foo.s');
    expect(suggestedFileName('foo.asm')).toBe('foo.asm');
    expect(suggestedFileName('foo.S')).toBe('foo.S');
  });
});
